import { createServerFn } from '@tanstack/react-start'
import { eq, sql, asc, and, isNull } from 'drizzle-orm'
import { db } from '../db'
import { products, barcodes, menuEntries, dismissedDuplicates } from '../db/schema'
import type { Category } from '../db/schema'
import { findCandidates, findDuplicatePairs } from '../lib/match'
import type { Candidate, CodeRef } from '../lib/match'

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
      suggestion: { name: string | null; brand: string | null; imageUrl: string | null; quantity: string | null } | null
      // Produits déjà en stock qui sont probablement le même produit
      // (pot unitaire ⇄ pack) : à rattacher plutôt que dupliquer.
      candidates: Candidate[]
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

    // Lookup Open Food Facts
    let suggestion: Extract<ScanResult, { status: 'unknown' }>['suggestion'] = null
    try {
      const res = await fetch(
        `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json?fields=product_name,product_name_fr,brands,image_front_url,quantity`,
        // OFF lent ou indisponible : on n'attend pas plus de 5 s (→ « inconnu »)
        { headers: { 'User-Agent': 'repas-bebe/1.0 (homelab app)' }, signal: AbortSignal.timeout(5000) },
      )
      if (res.ok) {
        const json = (await res.json()) as any
        if (json.status === 1 && json.product) {
          suggestion = {
            name: json.product.product_name_fr || json.product.product_name || null,
            brand: json.product.brands || null,
            imageUrl: json.product.image_front_url || null,
            quantity: json.product.quantity || null,
          }
        }
      }
    } catch {
      // OFF indisponible : on continue sans suggestion
    }

    const candidates = findCandidates(
      { code, name: suggestion?.name ?? null, brand: suggestion?.brand ?? null },
      await loadCodeRefs(),
    )

    return { status: 'unknown', barcode: code, suggestion, candidates }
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
      if (data.unitSize) {
        await db
          .update(products)
          .set({ unitSize: data.unitSize })
          .where(and(eq(products.id, productId), isNull(products.unitSize)))
      }
    } else if (data.newProduct) {
      const [p] = await db
        .insert(products)
        .values({
          name: data.newProduct.name,
          brand: data.newProduct.brand ?? null,
          imageUrl: data.newProduct.imageUrl ?? null,
          unitSize: data.newProduct.unitSize ?? null,
          // Les pots du soir sont toujours végé
          category: data.newProduct.slot === 'soir' ? 'vege' : data.newProduct.category,
          slot: data.newProduct.slot,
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

export const getProduct = createServerFn()
  .validator((data: { id: number }) => data)
  .handler(async ({ data }) => {
    const [p] = await db.select().from(products).where(eq(products.id, data.id))
    return p ?? null
  })

export const listProducts = createServerFn().handler(async () => {
  return db.select().from(products).orderBy(asc(products.slot), asc(products.category), asc(products.name))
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
export const listDuplicates = createServerFn().handler(async () => {
  const dismissed = await db.select().from(dismissedDuplicates)
  const refused = new Set(dismissed.map((d) => `${d.productA}-${d.productB}`))
  const pairs = findDuplicatePairs(await loadCodeRefs()).filter(
    (p) => !refused.has(`${Math.min(p.keepId, p.dropId)}-${Math.max(p.keepId, p.dropId)}`),
  )
  return { pairs, dismissedCount: dismissed.length }
})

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
    if (data.keepId === data.dropId) throw new Error('Produits identiques')
    return db.transaction(async (tx) => {
      const [drop] = await tx.select().from(products).where(eq(products.id, data.dropId))
      if (!drop) throw new Error('Produit à fusionner introuvable')
      await tx.update(barcodes).set({ productId: data.keepId }).where(eq(barcodes.productId, data.dropId))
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
          imageUrl: sql`COALESCE(${products.imageUrl}, ${drop.imageUrl})`,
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
