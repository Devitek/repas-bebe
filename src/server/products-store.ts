// Écritures sur les produits, côté serveur seulement. L'enfant et la langue sont
// reçus en paramètres : ces fonctions ne dépendent pas de la requête en cours et
// sont testées sur une vraie base (products-store.db.test.ts).
import type { I18n } from '@lingui/core'
import { t } from '@lingui/core/macro'
import { and, eq, inArray, isNull, sql } from 'drizzle-orm'
import { db } from '../db'
import type { Conn, Tx } from '../db'
import { barcodes, dismissedDuplicates, menuEntries, products } from '../db/schema'
import { storedForms } from '../lib/ean'
import type { Category, Rating } from '../db/schema'
import { normalizeUnitSize } from '../../shared-data/off.mjs'
import { setChildPrefs } from './children-store'
import { UserError } from './errors'

// Âge recommandé saisi : 1 à 48 mois, sinon inconnu.
export function cleanAge(n: number | null | undefined): number | null {
  return typeof n === 'number' && Number.isInteger(n) && n >= 1 && n <= 48 ? n : null
}

/**
 * Change le stock de plusieurs pots (jamais sous 0). Toujours dans l'ordre des
 * identifiants : deux enfants servis en même temps ne se bloquent pas.
 */
export async function changeStock(tx: Tx, changes: [productId: number, delta: number][]) {
  const byProduct = new Map<number, number>()
  for (const [id, delta] of changes) byProduct.set(id, (byProduct.get(id) ?? 0) + delta)
  for (const [id, delta] of [...byProduct].sort(([a], [b]) => a - b)) {
    if (delta === 0) continue
    await tx
      .update(products)
      .set({ stock: sql`GREATEST(${products.stock} + ${delta}, 0)` })
      .where(eq(products.id, id))
  }
}

// Enregistre des paires refusées (ordre normalisé a < b, sans doublon).
export async function dismissPairs(conn: Conn, pairs: [number, number][]) {
  const rows = pairs
    .filter(([a, b]) => a !== b)
    .map(([a, b]) => ({ productA: Math.min(a, b), productB: Math.max(a, b) }))
  if (rows.length === 0) return
  await conn.insert(dismissedDuplicates).values(rows).onConflictDoNothing()
}

export type NewBarcode = {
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
}

/**
 * Enregistre un code-barres (forme canonique) et ajoute ses pots au stock, pour
 * un nouveau produit ou un produit existant. Tout ou rien : un second essai après
 * une réponse perdue ne crée pas de produit et n'ajoute pas de pots.
 */
export async function registerCode(data: NewBarcode, i18n: I18n) {
  return db.transaction(async (tx) => {
    const [taken] = await tx.select().from(barcodes).where(inArray(barcodes.code, storedForms(data.code)))
    const alreadyTaken = () => new UserError(t(i18n)`Ce code-barres est déjà enregistré.`)
    if (taken) throw alreadyTaken()

    let productId: number
    if (data.existingProductId) {
      productId = data.existingProductId
      const [existing] = await tx.select({ id: products.id }).from(products).where(eq(products.id, productId))
      if (!existing) throw new UserError(t(i18n)`Produit introuvable`)
      if (data.imageUrl) {
        await tx
          .update(products)
          .set({ imageUrl: data.imageUrl })
          .where(and(eq(products.id, productId), isNull(products.imageUrl)))
      }
      const unitSize = normalizeUnitSize(data.unitSize)
      if (unitSize) {
        await tx
          .update(products)
          .set({ unitSize })
          .where(and(eq(products.id, productId), isNull(products.unitSize)))
      }
    } else if (data.newProduct) {
      if (!data.newProduct.name) throw new UserError(t(i18n)`Le nom est obligatoire`)
      const [p] = await tx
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
      await dismissPairs(tx, (data.rejectedCandidateIds ?? []).map((id) => [id, p.id]))
    } else {
      throw new Error('existingProductId ou newProduct requis')
    }

    // Enregistré au même instant par un autre appareil : l'erreur annule tout
    const [added] = await tx
      .insert(barcodes)
      .values({ code: data.code, productId, unitsPerPack: data.unitsPerPack })
      .onConflictDoNothing()
      .returning()
    if (!added) throw alreadyTaken()

    const [updated] = await tx
      .update(products)
      .set({ stock: sql`${products.stock} + ${data.unitsPerPack}` })
      .where(eq(products.id, productId))
      .returning()
    return { product: { id: updated.id, name: updated.name, stock: updated.stock }, added: data.unitsPerPack }
  })
}

/**
 * Fusionne `dropId` dans `keepId` : codes-barres, stock et menus sont rattachés
 * au produit conservé, puis le doublon est supprimé.
 */
export async function mergeInto(keepId: number, dropId: number, i18n: I18n) {
  if (keepId === dropId) throw new UserError(t(i18n)`Produits identiques`)
  return db.transaction(async (tx) => {
    const [drop] = await tx.select().from(products).where(eq(products.id, dropId))
    const [keep] = await tx.select({ id: products.id }).from(products).where(eq(products.id, keepId))
    if (!drop || !keep) throw new UserError(t(i18n)`Produit à fusionner introuvable`)
    await tx.update(barcodes).set({ productId: keepId }).where(eq(barcodes.productId, dropId))
    // Notes et choix des enfants : ceux du produit conservé priment, ceux du
    // produit absorbé complètent (la suppression en cascade les perdrait).
    await tx.execute(sql`
      INSERT INTO child_products (child_id, product_id, rating, in_menus, age_allowed)
      SELECT child_id, ${keepId}::int, rating, in_menus, age_allowed FROM child_products WHERE product_id = ${dropId}
      ON CONFLICT (child_id, product_id) DO UPDATE SET
        rating = COALESCE(child_products.rating, EXCLUDED.rating),
        in_menus = child_products.in_menus AND EXCLUDED.in_menus,
        age_allowed = child_products.age_allowed OR EXCLUDED.age_allowed`)
    await tx
      .update(menuEntries)
      .set({ productId: keepId })
      .where(eq(menuEntries.productId, dropId))
    // Les refus du produit absorbé sont reportés sur le produit conservé
    // (sinon la suppression en cascade les perdrait).
    await tx.execute(sql`
      INSERT INTO dismissed_duplicates (product_a, product_b)
      SELECT LEAST(${keepId}::int, other), GREATEST(${keepId}::int, other)
      FROM (
        SELECT CASE WHEN product_a = ${dropId} THEN product_b ELSE product_a END AS other
        FROM dismissed_duplicates
        WHERE product_a = ${dropId} OR product_b = ${dropId}
      ) s
      WHERE other <> ${keepId}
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
      .where(eq(products.id, keepId))
      .returning()
    await tx.delete(products).where(eq(products.id, dropId))
    return kept
  })
}

export type ProductChanges = {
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
}

/**
 * Enregistre les changements d'une fiche. Seuls les champs présents sont écrits :
 * la fiche n'envoie que ce qui a changé, pour ne pas écraser ce qui a été modifié
 * ailleurs entre-temps (pot scanné, note…). `childId` : l'enfant de la note et de
 * « Proposer dans les menus ».
 */
export async function saveChanges(data: ProductChanges, childId: number | null, i18n: I18n) {
  const name = data.name?.trim()
  if (name === '') throw new UserError(t(i18n)`Le nom est obligatoire`)
  const unitSize = data.unitSize === undefined ? undefined : normalizeUnitSize(data.unitSize)
  if (data.unitSize !== undefined && unitSize === undefined) {
    throw new UserError(t(i18n)`Contenance illisible : écris par exemple « 200 g ».`)
  }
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
    if (childId !== null) await setChildPrefs(childId, data.productId, { rating: data.rating, inMenus: data.inMenus }, tx)
    for (const c of data.codes ?? []) {
      await tx
        .update(barcodes)
        .set({ unitsPerPack: Math.max(1, Math.min(12, Math.round(c.unitsPerPack))) })
        .where(and(eq(barcodes.code, c.code), eq(barcodes.productId, data.productId)))
    }
  })
}
