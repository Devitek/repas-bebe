import { createServerFn } from '@tanstack/react-start'
import { t } from '@lingui/core/macro'
import { eq, sql, asc, and, inArray } from 'drizzle-orm'
import { db } from '../db'
import {
  products,
  barcodes,
  menus,
  menuEntries,
  dismissedDuplicates,
  children,
  childProducts,
  categoryEnum,
  ratingEnum,
  slotEnum,
} from '../db/schema'
import type { Category, Rating } from '../db/schema'
import { findCandidates, findDuplicatePairs } from '../lib/match'
import { fetchOff, offValues } from '../../shared-data/off.mjs'
import { saveOffSnapshot } from './share-store'
import type { Candidate, CodeRef } from '../lib/match'
import { canonicalEan, storedForms } from '../lib/ean'
import { mondayOf } from './menu-logic'
import { lookupShared } from './shared-store'
import { serverI18n } from './i18n-server'
import { requireChild, resolveChild, setChildPrefs, withChildPrefs } from './children-store'
import { dismissPairs, mergeInto, registerCode, saveChanges } from './products-store'
import type { NewBarcode, ProductChanges } from './products-store'
import { UserError } from './errors'
import { MAX_NAME, MAX_STOCK, MAX_UNITS, bool, id, imageUrl, int, list, nullable, oneOf, optional, text } from './input'

// ---------- Données reçues ----------

// D'anciens codes sont du texte libre : large, mais pas sans limite
const MAX_CODE = 200

const classInput = (data: { slot: 'midi' | 'soir'; category: Category }) => ({
  slot: oneOf(data.slot, slotEnum.enumValues),
  category: oneOf(data.category, categoryEnum.enumValues),
})
const ageInput = (value: number | null) => nullable(value, (n) => int(n, 1, 48))

const newBarcodeInput = (data: NewBarcode): NewBarcode => ({
  code: text(data?.code, MAX_CODE),
  unitsPerPack: int(data.unitsPerPack, 1, MAX_UNITS),
  existingProductId: optional(data.existingProductId, id),
  imageUrl: imageUrl(data.imageUrl) ?? undefined,
  unitSize: optional(data.unitSize, (s) => text(s, MAX_NAME)),
  rejectedCandidateIds: optional(data.rejectedCandidateIds, (ids) => list(ids, id)),
  newProduct: optional(data.newProduct, (p: NonNullable<NewBarcode['newProduct']>) => ({
    name: text(p?.name, MAX_NAME),
    brand: optional(p.brand, (b) => text(b, MAX_NAME)),
    imageUrl: imageUrl(p.imageUrl) ?? undefined,
    unitSize: optional(p.unitSize, (s) => text(s, MAX_NAME)),
    ...classInput(p),
    minAgeMonths: optional(p.minAgeMonths, ageInput),
  })),
})

const changesInput = (data: ProductChanges): ProductChanges => ({
  productId: id(data?.productId),
  name: optional(data.name, (n) => text(n, MAX_NAME)),
  brand: optional(data.brand, (b) => nullable(b, (v) => text(v, MAX_NAME))),
  // Créneau et catégorie vont ensemble : l'un sans l'autre est refusé
  ...(data.slot !== undefined || data.category !== undefined
    ? classInput({ slot: data.slot!, category: data.category! })
    : {}),
  stock: optional(data.stock, (n) => int(n, 0, MAX_STOCK)),
  codes: optional(data.codes, (codes) =>
    list(codes, (c) => ({ code: text(c?.code, MAX_CODE), unitsPerPack: int(c.unitsPerPack, 1, MAX_UNITS) })),
  ),
  rating: optional(data.rating, (r) => nullable(r, (v) => oneOf(v, ratingEnum.enumValues))),
  inMenus: optional(data.inMenus, bool),
  unitSize: optional(data.unitSize, (s) => nullable(s, (v) => text(v, MAX_NAME))),
  minAgeMonths: optional(data.minAgeMonths, ageInput),
  ageAllowed: optional(data.ageAllowed, (a) => list(a, (x) => ({ childId: id(x?.childId), allowed: bool(x.allowed) }))),
})

async function loadCodeRefs(): Promise<CodeRef[]> {
  return db
    .select({
      code: barcodes.code,
      unitsPerPack: barcodes.unitsPerPack,
      productId: products.id,
      productName: products.name,
      productBrand: products.brand,
    })
    .from(barcodes)
    .innerJoin(products, eq(barcodes.productId, products.id))
}

// Doublons probables encore proposés (hors paires refusées).
async function visibleDuplicates() {
  const dismissed = await db.select().from(dismissedDuplicates)
  const refused = new Set(dismissed.map((d) => `${d.productA}-${d.productB}`))
  const pairs = findDuplicatePairs(await loadCodeRefs()).filter(
    (p) => !refused.has(`${Math.min(p.keepId, p.dropId)}-${Math.max(p.keepId, p.dropId)}`),
  )
  return { pairs, dismissedCount: dismissed.length }
}

export type ScanResult =
  | {
      status: 'known'
      product: {
        id: number
        name: string
        stock: number
        category: Category
        slot: 'midi' | 'soir'
        brand: string | null
        imageUrl: string | null
        unitSize: string | null
      }
      added: number
    }
  | {
      status: 'unknown'
      barcode: string
      suggestion: {
        name: string | null
        brand: string | null
        imageUrl: string | null
        quantity: string | null
        // Âge recommandé lu sur Open Food Facts (catégorie ou nom), en mois
        minAgeMonths: number | null
      } | null
      // Produits déjà en stock qui sont probablement le même produit
      // (pot unitaire ⇄ pack) : à rattacher plutôt que dupliquer.
      candidates: Candidate[]
      // Correction de la base partagée (si activée) : prioritaire sur
      // Open Food Facts et sur la détection automatique.
      shared: {
        name: string | null
        brand: string | null
        category: Category | null
        slot: 'midi' | 'soir' | null
        unitSize: string | null
        minAgeMonths: number | null
        units: number
      } | null
    }

// Code déjà enregistré, sous la forme lue ou une forme équivalente.
async function findBarcode(text: string) {
  const forms = storedForms(text)
  const rows = await db.select().from(barcodes).where(inArray(barcodes.code, forms))
  return rows.sort((a, b) => forms.indexOf(a.code) - forms.indexOf(b.code))[0]
}

// Code inconnu : seul un vrai code de produit est cherché puis enregistré.
function requireEan(text: string): string {
  const code = canonicalEan(text)
  if (!code) throw new UserError(t(serverI18n())`Ce code n'est pas un code-barres de produit.`)
  return code
}

// Scan d'un code-barres : si connu → incrémente le stock,
// sinon → lookup Open Food Facts pour pré-remplir le formulaire.
export const scanBarcode = createServerFn({ method: 'POST' })
  .validator((data: { code: string }) => ({ code: text(data?.code, MAX_CODE) }))
  .handler(async ({ data }): Promise<ScanResult> => {
    const existing = await findBarcode(data.code)

    if (existing) {
      const [updated] = await db
        .update(products)
        .set({ stock: sql`${products.stock} + ${existing.unitsPerPack}` })
        .where(eq(products.id, existing.productId))
        .returning()
      return {
        status: 'known',
        product: {
          id: updated.id,
          name: updated.name,
          stock: updated.stock,
          category: updated.category,
          slot: updated.slot,
          brand: updated.brand,
          imageUrl: updated.imageUrl,
          unitSize: updated.unitSize,
        },
        added: existing.unitsPerPack,
      }
    }

    return unknownResult(requireEan(data.code))
  })

// Code inconnu : recherche Open Food Facts et rapprochements possibles.
async function unknownResult(code: string): Promise<Extract<ScanResult, { status: 'unknown' }>> {
    // Lookup Open Food Facts
    let suggestion: Extract<ScanResult, { status: 'unknown' }>['suggestion'] = null
    try {
      // OFF lent ou indisponible : on n'attend pas plus de 5 s (→ « inconnu »)
      const product = await fetchOff(code, { timeoutMs: 5000 })
      // Gardée pour « Partager mes corrections » (ce que disait OFF)
      await saveOffSnapshot(code, product)
      if (product) {
        const v = offValues(product)
        suggestion = {
          name: v.name,
          brand: v.brand,
          imageUrl: product.image_front_url || null,
          quantity: product.quantity || null,
          minAgeMonths: v.minAgeMonths,
        }
      }
    } catch {
      // OFF indisponible : on continue sans suggestion
    }

    const match = await lookupShared(code)
    const shared = match
      ? {
          name: match.entry.name ?? null,
          brand: match.entry.brand ?? null,
          category: (match.entry.category as Category | undefined) ?? null,
          slot: match.entry.slot ?? null,
          unitSize: match.entry.unitSize ?? null,
          minAgeMonths: match.entry.minAgeMonths ?? null,
          units: match.units,
        }
      : null

    const refs = await loadCodeRefs()
    let candidates = findCandidates(
      {
        code,
        name: shared?.name ?? suggestion?.name ?? null,
        brand: shared?.brand ?? suggestion?.brand ?? null,
      },
      refs,
    )
    // La base partagée relie ce code à un autre déjà en stock (pot ⇄ pack) :
    // c'est le rapprochement le plus sûr, il passe en tête.
    if (match) {
      const others = new Set(match.entry.codes.map((c) => c.code).filter((c) => c !== code))
      const linked = refs.find((r) => others.has(r.code))
      if (linked) {
        candidates = [
          {
            productId: linked.productId,
            productName: linked.productName,
            via: 'shared' as const,
            siblingCode: linked.code,
            siblingUnits: linked.unitsPerPack,
            reason: `même produit que ${linked.code} dans la base partagée`,
            score: 10,
          },
          ...candidates.filter((c) => c.productId !== linked.productId),
        ]
      }
    }

    return { status: 'unknown', barcode: code, suggestion, candidates, shared }
}

// Lecture d'un code-barres SANS toucher au stock (inventaire) : produit et
// nombre de pots du code, ou code inconnu (même réponse que le scan).
export const lookupBarcode = createServerFn({ method: 'POST' })
  .validator((data: { code: string }) => ({ code: text(data?.code, MAX_CODE) }))
  .handler(async ({ data }): Promise<ScanResult> => {
    const existing = await findBarcode(data.code)
    if (!existing) return unknownResult(requireEan(data.code))
    const [p] = await db.select().from(products).where(eq(products.id, existing.productId))
    return {
      status: 'known',
      product: {
        id: p.id,
        name: p.name,
        stock: p.stock,
        category: p.category,
        slot: p.slot,
        brand: p.brand,
        imageUrl: p.imageUrl,
        unitSize: p.unitSize,
      },
      added: existing.unitsPerPack,
    }
  })

// Enregistre un code-barres inconnu :
// - soit en créant un nouveau produit
// - soit en le liant à un produit existant (cas du pack de 2)
export const registerBarcode = createServerFn({ method: 'POST' })
  .validator(newBarcodeInput)
  .handler(({ data }) => registerCode({ ...data, code: requireEan(data.code) }, serverI18n()))

// Produits avec la note de l'enfant courant (aucune s'il n'est pas choisi).
export const listProducts = createServerFn().handler(async () => {
  const { current } = await resolveChild()
  const [plain, codes] = await Promise.all([
    db.select().from(products).orderBy(asc(products.slot), asc(products.name)),
    db
      .select({ productId: barcodes.productId, code: barcodes.code, unitsPerPack: barcodes.unitsPerPack })
      .from(barcodes)
      .orderBy(asc(barcodes.unitsPerPack), asc(barcodes.code)),
  ])
  const rows = current
    ? await withChildPrefs(current.id, plain)
    : plain.map((p) => ({ ...p, rating: null, inMenus: true, ageAllowed: false }))
  return rows.map((p) => ({
    ...p,
    codes: codes.filter((c) => c.productId === p.id).map(({ code, unitsPerPack }) => ({ code, unitsPerPack })),
  }))
})

export const adjustStock = createServerFn({ method: 'POST' })
  .validator((data: { productId: number; delta: number }) => ({
    productId: id(data?.productId),
    delta: int(data.delta, -999, 999),
  }))
  .handler(async ({ data }) => {
    const [updated] = await db
      .update(products)
      .set({ stock: sql`GREATEST(${products.stock} + ${data.delta}, 0)` })
      .where(eq(products.id, data.productId))
      .returning()
    return updated
  })

// Corriger la catégorie / le créneau d'un produit mal classé
export const updateProduct = createServerFn({ method: 'POST' })
  .validator((data: { productId: number; category: Category; slot: 'midi' | 'soir' }) => ({
    productId: id(data?.productId),
    ...classInput(data),
  }))
  .handler(async ({ data }) => {
    const [updated] = await db
      .update(products)
      .set({
        // Les pots du soir sont toujours végé
        category: data.slot === 'soir' ? 'vege' : data.category,
        slot: data.slot,
      })
      .where(eq(products.id, data.productId))
      .returning()
    return updated
  })

// Doublons probables déjà en base (ex. pot unitaire et pack enregistrés
// comme deux produits distincts avant la détection automatique).
export const listDuplicates = createServerFn().handler(async () => visibleDuplicates())

// « Ce ne sont pas les mêmes produits » : la paire n'est plus proposée.
export const dismissDuplicate = createServerFn({ method: 'POST' })
  .validator((data: { productA: number; productB: number }) => ({
    productA: id(data?.productA),
    productB: id(data.productB),
  }))
  .handler(async ({ data }) => {
    await dismissPairs(db, [[data.productA, data.productB]])
    return { ok: true }
  })

// Annule tous les refus (en cas d'erreur) : les paires sont reproposées.
export const clearDismissedDuplicates = createServerFn({ method: 'POST' }).handler(async () => {
  await db.delete(dismissedDuplicates)
  return { ok: true }
})

// Fusionne `dropId` dans `keepId` : codes-barres, stock et menus sont
// rattachés au produit conservé, puis le doublon est supprimé.
export const mergeProducts = createServerFn({ method: 'POST' })
  .validator((data: { keepId: number; dropId: number }) => ({ keepId: id(data?.keepId), dropId: id(data.dropId) }))
  .handler(({ data }) => mergeInto(data.keepId, data.dropId, serverI18n()))

export const deleteProduct = createServerFn({ method: 'POST' })
  .validator((data: { productId: number }) => ({ productId: id(data?.productId) }))
  .handler(async ({ data }) => {
    await db.delete(products).where(eq(products.id, data.productId))
    return { ok: true }
  })

// ---------- Fiche produit ----------

// Tout ce qu'affiche la fiche : produit, codes-barres, doublons probables
// (hors refus) et place dans le menu de la semaine en cours.
export const getProductDetail = createServerFn()
  .validator((data: { id: number }) => ({ id: id(data?.id) }))
  .handler(async ({ data }) => {
    const [plain] = await db.select().from(products).where(eq(products.id, data.id))
    if (!plain) return null
    // Note et « Proposer dans les menus » : ceux de l'enfant courant
    const { current } = await resolveChild()
    const [product] = current ? await withChildPrefs(current.id, [plain]) : [{ ...plain, rating: null, inMenus: true, ageAllowed: false }]

    const codes = await db
      .select({ code: barcodes.code, unitsPerPack: barcodes.unitsPerPack })
      .from(barcodes)
      .where(eq(barcodes.productId, data.id))
      .orderBy(asc(barcodes.unitsPerPack), asc(barcodes.code))

    const { pairs } = await visibleDuplicates()
    const mine = pairs.filter((p) => p.keepId === data.id || p.dropId === data.id)
    const others = mine.length
      ? await db.select().from(products).where(inArray(products.id, mine.map((p) => (p.keepId === data.id ? p.dropId : p.keepId))))
      : []
    const duplicates = mine.flatMap((p) => {
      const otherId = p.keepId === data.id ? p.dropId : p.keepId
      const o = others.find((x) => x.id === otherId)
      if (!o) return []
      return [
        {
          productId: o.id,
          name: o.name,
          brand: o.brand,
          stock: o.stock,
          imageUrl: o.imageUrl,
          via: p.via,
          otherCode: p.keepId === data.id ? p.dropCode : p.keepCode,
        },
      ]
    })

    // Menus de la semaine en cours, de tous les enfants (le stock est commun)
    const weekStart = mondayOf(new Date())
    const menuSlots = await db
      .select({ day: menuEntries.day, slot: menuEntries.slot, childId: menus.childId, childName: children.name })
      .from(menuEntries)
      .innerJoin(menus, eq(menuEntries.menuId, menus.id))
      .innerJoin(children, eq(menus.childId, children.id))
      .where(and(eq(menus.weekStart, weekStart), eq(menuEntries.productId, data.id)))
      .orderBy(asc(children.createdAt), asc(menuEntries.day), asc(menuEntries.slot))

    // Autorisations d'âge de chaque enfant (la fiche montre tout le foyer)
    const ageAllowedFor = (
      await db
        .select({ childId: childProducts.childId })
        .from(childProducts)
        .where(and(eq(childProducts.productId, data.id), eq(childProducts.ageAllowed, true)))
    ).map((r) => r.childId)

    return { product, codes, duplicates, menuSlots, childId: current?.id ?? null, ageAllowedFor }
  })

// Enregistre le brouillon de la fiche.
export const saveProduct = createServerFn({ method: 'POST' })
  .validator(changesInput)
  .handler(async ({ data }) => {
    const perChild = data.rating !== undefined || data.inMenus !== undefined
    const child = perChild ? await requireChild() : null
    await saveChanges(data, child?.id ?? null, serverI18n())
    return { ok: true }
  })

export type BarcodeResult =
  | { status: 'ok' }
  | { status: 'invalid' }
  | { status: 'taken'; takenBy: { id: number; name: string } }

// `replaced` : code que le nouveau remplace, peut-être le même sous une autre forme.
async function checkNewCode(code: string | null, replaced?: string): Promise<BarcodeResult> {
  if (!code) return { status: 'invalid' }
  const [owner] = await db
    .select({ id: products.id, name: products.name })
    .from(barcodes)
    .innerJoin(products, eq(barcodes.productId, products.id))
    .where(inArray(barcodes.code, storedForms(code).filter((c) => c !== replaced)))
  if (owner) return { status: 'taken', takenBy: owner }
  return { status: 'ok' }
}

// Ajoute un code-barres au produit (ex. celui du pack). Le stock ne change pas.
export const addBarcode = createServerFn({ method: 'POST' })
  .validator((data: { productId: number; code: string; unitsPerPack: number }) => ({
    productId: id(data?.productId),
    code: text(data.code, MAX_CODE),
    unitsPerPack: int(data.unitsPerPack, 1, MAX_UNITS),
  }))
  .handler(async ({ data }): Promise<BarcodeResult> => {
    const code = canonicalEan(data.code)
    const check = await checkNewCode(code)
    if (!code || check.status !== 'ok') return check
    await db.insert(barcodes).values({
      code,
      productId: data.productId,
      unitsPerPack: data.unitsPerPack,
    })
    return { status: 'ok' }
  })

// Remplace un code (« Modifier » / « Rescanner »), en gardant ses pots par code.
export const replaceBarcode = createServerFn({ method: 'POST' })
  .validator((data: { productId: number; oldCode: string; newCode: string }) => ({
    productId: id(data?.productId),
    oldCode: text(data.oldCode, MAX_CODE),
    newCode: text(data.newCode, MAX_CODE),
  }))
  .handler(async ({ data }): Promise<BarcodeResult> => {
    const code = canonicalEan(data.newCode)
    if (code === data.oldCode) return { status: 'ok' }
    const check = await checkNewCode(code, data.oldCode)
    if (!code || check.status !== 'ok') return check
    await db
      .update(barcodes)
      .set({ code })
      .where(and(eq(barcodes.code, data.oldCode), eq(barcodes.productId, data.productId)))
    return { status: 'ok' }
  })

export const removeBarcode = createServerFn({ method: 'POST' })
  .validator((data: { productId: number; code: string }) => ({
    productId: id(data?.productId),
    code: text(data.code, MAX_CODE),
  }))
  .handler(async ({ data }) => {
    await db.delete(barcodes).where(and(eq(barcodes.code, data.code), eq(barcodes.productId, data.productId)))
    return { ok: true }
  })

// « Déplacer le code ici » : le code appartenait à un autre produit.
// `replaceCode` : en modification, l'ancien code du produit est retiré.
export const moveBarcode = createServerFn({ method: 'POST' })
  .validator((data: { productId: number; code: string; unitsPerPack?: number; replaceCode?: string }) => ({
    productId: id(data?.productId),
    code: text(data.code, MAX_CODE),
    unitsPerPack: optional(data.unitsPerPack, (n) => int(n, 1, MAX_UNITS)),
    replaceCode: optional(data.replaceCode, (c) => text(c, MAX_CODE)),
  }))
  .handler(async ({ data }) => {
    const code = requireEan(data.code)
    await db.transaction(async (tx) => {
      if (data.replaceCode && data.replaceCode !== code) {
        await tx
          .delete(barcodes)
          .where(and(eq(barcodes.code, data.replaceCode), eq(barcodes.productId, data.productId)))
      }
      await tx
        .update(barcodes)
        .set({
          productId: data.productId,
          ...(data.unitsPerPack ? { unitsPerPack: data.unitsPerPack } : {}),
        })
        .where(inArray(barcodes.code, storedForms(code)))
    })
    return { ok: true }
  })

// ---------- Note du pot ----------

// Note immédiate (depuis le menu) : la note de l'enfant courant pour ce pot,
// valable partout. Renvoie la note précédente pour « Annuler ».
export const rateProduct = createServerFn({ method: 'POST' })
  .validator((data: { productId: number; rating: Rating | null }) => ({
    productId: id(data?.productId),
    rating: nullable(data.rating, (n) => oneOf(n, ratingEnum.enumValues)),
  }))
  .handler(async ({ data }) => {
    const i18n = serverI18n()
    const child = await requireChild()
    const [plain] = await db.select().from(products).where(eq(products.id, data.productId))
    if (!plain) throw new UserError(t(i18n)`Produit introuvable`)
    const [before] = await withChildPrefs(child.id, [plain])
    await setChildPrefs(child.id, data.productId, { rating: data.rating })
    return { previous: before.rating, rating: data.rating }
  })
