import { createServerFn } from '@tanstack/react-start'
import { t } from '@lingui/core/macro'
import { eq, sql, asc, and, isNull, inArray } from 'drizzle-orm'
import { db } from '../db'
import { products, barcodes, menus, menuEntries, dismissedDuplicates, children, childProducts } from '../db/schema'
import type { Category, Rating } from '../db/schema'
import { findCandidates, findDuplicatePairs } from '../lib/match'
import { fetchOff, normalizeUnitSize, offValues } from '../../shared-data/off.mjs'
import { saveOffSnapshot } from './share-store'
import type { Candidate, CodeRef } from '../lib/match'
import { digitsOnly, isValidEan } from '../lib/ean'
import { mondayOf } from './menu-logic'
import { lookupShared } from './shared-store'
import { serverI18n } from './i18n-server'
import { requireChild, resolveChild, setChildPrefs, withChildPrefs } from './children-store'

// Âge recommandé saisi : 1 à 48 mois, sinon inconnu.
function cleanAge(n: number | null | undefined): number | null {
  return typeof n === 'number' && Number.isInteger(n) && n >= 1 && n <= 48 ? n : null
}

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

// Enregistre des paires refusées (ordre normalisé a < b, sans doublon).
async function dismissPairs(pairs: [number, number][]) {
  const rows = pairs
    .filter(([a, b]) => a !== b)
    .map(([a, b]) => ({ productA: Math.min(a, b), productB: Math.max(a, b) }))
  if (rows.length === 0) return
  await db.insert(dismissedDuplicates).values(rows).onConflictDoNothing()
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

// Scan d'un code-barres : si connu → incrémente le stock,
// sinon → lookup Open Food Facts pour pré-remplir le formulaire.
export const scanBarcode = createServerFn({ method: 'POST' })
  .validator((data: { code: string }) => data)
  .handler(async ({ data }): Promise<ScanResult> => {
    const code = data.code.trim()
    const existing = await db.query.barcodes.findFirst({
      where: eq(barcodes.code, code),
    })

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

    return unknownResult(code)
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
  .validator((data: { code: string }) => data)
  .handler(async ({ data }): Promise<ScanResult> => {
    const code = data.code.trim()
    const existing = await db.query.barcodes.findFirst({ where: eq(barcodes.code, code) })
    if (!existing) return unknownResult(code)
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
  .validator(
    (data: {
      code: string
      unitsPerPack: number
      existingProductId?: number
      // Photo OFF du code rattaché, pour compléter un produit qui n'en a pas
      imageUrl?: string
      // Contenance d'un pot (« 200 g »), pour compléter un produit qui n'en a pas
      unitSize?: string
      // Candidats proposés au scan mais refusés (« nouveau produit ») :
      // la fusion avec eux ne sera plus proposée.
      rejectedCandidateIds?: number[]
      newProduct?: {
        name: string
        brand?: string
        imageUrl?: string
        unitSize?: string
        category: Category
        slot: 'midi' | 'soir'
        minAgeMonths?: number | null
      }
    }) => data,
  )
  .handler(async ({ data }) => {
    let productId: number
    if (data.existingProductId) {
      productId = data.existingProductId
      if (data.imageUrl) {
        await db
          .update(products)
          .set({ imageUrl: data.imageUrl })
          .where(and(eq(products.id, productId), isNull(products.imageUrl)))
      }
      const unitSize = normalizeUnitSize(data.unitSize)
      if (unitSize) {
        await db
          .update(products)
          .set({ unitSize })
          .where(and(eq(products.id, productId), isNull(products.unitSize)))
      }
    } else if (data.newProduct) {
      const [p] = await db
        .insert(products)
        .values({
          name: data.newProduct.name,
          brand: data.newProduct.brand ?? null,
          imageUrl: data.newProduct.imageUrl ?? null,
          unitSize: normalizeUnitSize(data.newProduct.unitSize) ?? null,
          // Les pots du soir sont toujours végé
          category: data.newProduct.slot === 'soir' ? 'vege' : data.newProduct.category,
          slot: data.newProduct.slot,
          minAgeMonths: cleanAge(data.newProduct.minAgeMonths),
          stock: 0,
        })
        .returning()
      productId = p.id
      await dismissPairs((data.rejectedCandidateIds ?? []).map((id) => [id, p.id]))
    } else {
      throw new Error('existingProductId ou newProduct requis')
    }

    await db.insert(barcodes).values({
      code: data.code.trim(),
      productId,
      unitsPerPack: data.unitsPerPack,
    })

    const [updated] = await db
      .update(products)
      .set({ stock: sql`${products.stock} + ${data.unitsPerPack}` })
      .where(eq(products.id, productId))
      .returning()

    return { product: { id: updated.id, name: updated.name, stock: updated.stock }, added: data.unitsPerPack }
  })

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
  .validator((data: { productId: number; delta: number }) => data)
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
  .validator((data: { productId: number; category: Category; slot: 'midi' | 'soir' }) => data)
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
  .validator((data: { productA: number; productB: number }) => data)
  .handler(async ({ data }) => {
    await dismissPairs([[data.productA, data.productB]])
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
  .validator((data: { keepId: number; dropId: number }) => data)
  .handler(async ({ data }) => {
    const i18n = serverI18n()
    if (data.keepId === data.dropId) throw new Error(t(i18n)`Produits identiques`)
    return db.transaction(async (tx) => {
      const [drop] = await tx.select().from(products).where(eq(products.id, data.dropId))
      const [keep] = await tx.select({ id: products.id }).from(products).where(eq(products.id, data.keepId))
      if (!drop || !keep) throw new Error(t(i18n)`Produit à fusionner introuvable`)
      await tx.update(barcodes).set({ productId: data.keepId }).where(eq(barcodes.productId, data.dropId))
      // Notes et choix des enfants : ceux du produit conservé priment, ceux du
      // produit absorbé complètent (la suppression en cascade les perdrait).
      await tx.execute(sql`
        INSERT INTO child_products (child_id, product_id, rating, in_menus, age_allowed)
        SELECT child_id, ${data.keepId}::int, rating, in_menus, age_allowed FROM child_products WHERE product_id = ${data.dropId}
        ON CONFLICT (child_id, product_id) DO UPDATE SET
          rating = COALESCE(child_products.rating, EXCLUDED.rating),
          in_menus = child_products.in_menus AND EXCLUDED.in_menus,
          age_allowed = child_products.age_allowed OR EXCLUDED.age_allowed`)
      await tx
        .update(menuEntries)
        .set({ productId: data.keepId })
        .where(eq(menuEntries.productId, data.dropId))
      // Les refus du produit absorbé sont reportés sur le produit conservé
      // (sinon la suppression en cascade les perdrait).
      await tx.execute(sql`
        INSERT INTO dismissed_duplicates (product_a, product_b)
        SELECT LEAST(${data.keepId}::int, other), GREATEST(${data.keepId}::int, other)
        FROM (
          SELECT CASE WHEN product_a = ${data.dropId} THEN product_b ELSE product_a END AS other
          FROM dismissed_duplicates
          WHERE product_a = ${data.dropId} OR product_b = ${data.dropId}
        ) s
        WHERE other <> ${data.keepId}
        ON CONFLICT DO NOTHING`)
      const [kept] = await tx
        .update(products)
        .set({
          stock: sql`${products.stock} + ${drop.stock}`,
          // Le produit conservé prime, le doublon complète ce qui lui manque
          brand: sql`COALESCE(${products.brand}, ${drop.brand})`,
          imageUrl: sql`COALESCE(${products.imageUrl}, ${drop.imageUrl})`,
          unitSize: sql`COALESCE(${products.unitSize}, ${drop.unitSize})`,
          minAgeMonths: sql`COALESCE(${products.minAgeMonths}, ${drop.minAgeMonths})`,
        })
        .where(eq(products.id, data.keepId))
        .returning()
      await tx.delete(products).where(eq(products.id, data.dropId))
      return kept
    })
  })

export const deleteProduct = createServerFn({ method: 'POST' })
  .validator((data: { productId: number }) => data)
  .handler(async ({ data }) => {
    await db.delete(products).where(eq(products.id, data.productId))
    return { ok: true }
  })

// ---------- Fiche produit ----------

// Tout ce qu'affiche la fiche : produit, codes-barres, doublons probables
// (hors refus) et place dans le menu de la semaine en cours.
export const getProductDetail = createServerFn()
  .validator((data: { id: number }) => data)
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

// Enregistre le brouillon de la fiche. Seuls les champs présents sont écrits :
// la fiche n'envoie que ce qui a changé, pour ne pas écraser ce qui a été
// modifié ailleurs entre-temps (pot scanné, note…).
export const saveProduct = createServerFn({ method: 'POST' })
  .validator(
    (data: {
      productId: number
      name?: string
      brand?: string | null
      // Créneau et catégorie vont ensemble (un pot du soir est végétarien)
      slot?: 'midi' | 'soir'
      category?: Category
      // Valeur absolue, après un comptage
      stock?: number
      // Pots par code-barres, pour les codes à changer
      codes?: { code: string; unitsPerPack: number }[]
      rating?: Rating | null
      inMenus?: boolean
      // Contenance d'un pot (« 200 g » ; null : inconnue)
      unitSize?: string | null
      // Âge recommandé (mois, null = inconnu) et autorisations de chaque enfant
      minAgeMonths?: number | null
      ageAllowed?: { childId: number; allowed: boolean }[]
    }) => data,
  )
  .handler(async ({ data }) => {
    const name = data.name?.trim()
    if (name === '') throw new Error(t(serverI18n())`Le nom est obligatoire`)
    const unitSize = data.unitSize === undefined ? undefined : normalizeUnitSize(data.unitSize)
    if (data.unitSize !== undefined && unitSize === undefined) {
      throw new Error(t(serverI18n())`Contenance illisible : écris par exemple « 200 g ».`)
    }
    const perChild = data.rating !== undefined || data.inMenus !== undefined
    const child = perChild ? await requireChild() : null
    const set = {
      ...(name !== undefined ? { name } : {}),
      ...(data.brand !== undefined ? { brand: data.brand?.trim() || null } : {}),
      // Les pots du soir sont toujours végé
      ...(data.slot && data.category
        ? { slot: data.slot, category: data.slot === 'soir' ? ('vege' as const) : data.category }
        : {}),
      ...(data.stock !== undefined ? { stock: Math.max(0, Math.round(data.stock)) } : {}),
      ...(data.minAgeMonths !== undefined ? { minAgeMonths: cleanAge(data.minAgeMonths) } : {}),
      ...(unitSize !== undefined ? { unitSize } : {}),
    }
    await db.transaction(async (tx) => {
      // Drizzle refuse une mise à jour sans aucun champ
      if (Object.keys(set).length > 0) await tx.update(products).set(set).where(eq(products.id, data.productId))
      for (const a of data.ageAllowed ?? []) {
        await setChildPrefs(a.childId, data.productId, { ageAllowed: a.allowed }, tx)
      }
      if (child) await setChildPrefs(child.id, data.productId, { rating: data.rating, inMenus: data.inMenus }, tx)
      for (const c of data.codes ?? []) {
        await tx
          .update(barcodes)
          .set({ unitsPerPack: Math.max(1, Math.min(12, Math.round(c.unitsPerPack))) })
          .where(and(eq(barcodes.code, c.code), eq(barcodes.productId, data.productId)))
      }
    })
    return { ok: true }
  })

export type BarcodeResult =
  | { status: 'ok' }
  | { status: 'invalid' }
  | { status: 'taken'; takenBy: { id: number; name: string } }

async function checkNewCode(code: string, productId: number): Promise<BarcodeResult> {
  if (!isValidEan(code)) return { status: 'invalid' }
  const [owner] = await db
    .select({ id: products.id, name: products.name })
    .from(barcodes)
    .innerJoin(products, eq(barcodes.productId, products.id))
    .where(eq(barcodes.code, code))
  if (owner) return { status: 'taken', takenBy: owner }
  return { status: 'ok' }
}

// Ajoute un code-barres au produit (ex. celui du pack). Le stock ne change pas.
export const addBarcode = createServerFn({ method: 'POST' })
  .validator((data: { productId: number; code: string; unitsPerPack: number }) => data)
  .handler(async ({ data }): Promise<BarcodeResult> => {
    const code = digitsOnly(data.code)
    const check = await checkNewCode(code, data.productId)
    if (check.status !== 'ok') return check
    await db.insert(barcodes).values({
      code,
      productId: data.productId,
      unitsPerPack: Math.max(1, Math.min(12, Math.round(data.unitsPerPack))),
    })
    return { status: 'ok' }
  })

// Remplace un code (« Modifier » / « Rescanner »), en gardant ses pots par code.
export const replaceBarcode = createServerFn({ method: 'POST' })
  .validator((data: { productId: number; oldCode: string; newCode: string }) => data)
  .handler(async ({ data }): Promise<BarcodeResult> => {
    const code = digitsOnly(data.newCode)
    if (code === data.oldCode) return { status: 'ok' }
    const check = await checkNewCode(code, data.productId)
    if (check.status !== 'ok') return check
    await db
      .update(barcodes)
      .set({ code })
      .where(and(eq(barcodes.code, data.oldCode), eq(barcodes.productId, data.productId)))
    return { status: 'ok' }
  })

export const removeBarcode = createServerFn({ method: 'POST' })
  .validator((data: { productId: number; code: string }) => data)
  .handler(async ({ data }) => {
    await db.delete(barcodes).where(and(eq(barcodes.code, data.code), eq(barcodes.productId, data.productId)))
    return { ok: true }
  })

// « Déplacer le code ici » : le code appartenait à un autre produit.
// `replaceCode` : en modification, l'ancien code du produit est retiré.
export const moveBarcode = createServerFn({ method: 'POST' })
  .validator((data: { productId: number; code: string; unitsPerPack?: number; replaceCode?: string }) => data)
  .handler(async ({ data }) => {
    const code = digitsOnly(data.code)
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
          ...(data.unitsPerPack ? { unitsPerPack: Math.max(1, Math.min(12, data.unitsPerPack)) } : {}),
        })
        .where(eq(barcodes.code, code))
    })
    return { ok: true }
  })

// ---------- Note du pot ----------

const RATINGS: Rating[] = ['adore', 'bof', 'pas_aime']

// Note immédiate (depuis le menu) : la note de l'enfant courant pour ce pot,
// valable partout. Renvoie la note précédente pour « Annuler ».
export const rateProduct = createServerFn({ method: 'POST' })
  .validator((data: { productId: number; rating: Rating | null }) => data)
  .handler(async ({ data }) => {
    const i18n = serverI18n()
    if (data.rating !== null && !RATINGS.includes(data.rating)) throw new Error(t(i18n)`Note inconnue`)
    const child = await requireChild()
    const [plain] = await db.select().from(products).where(eq(products.id, data.productId))
    if (!plain) throw new Error(t(i18n)`Produit introuvable`)
    const [before] = await withChildPrefs(child.id, [plain])
    await setChildPrefs(child.id, data.productId, { rating: data.rating })
    return { previous: before.rating, rating: data.rating }
  })
