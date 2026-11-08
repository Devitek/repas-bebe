import { createServerFn } from '@tanstack/react-start'
import { eq, sql, asc } from 'drizzle-orm'
import { db } from '../db'
import { products, barcodes } from '../db/schema'
import type { Category } from '../db/schema'

export type ScanResult =
  | {
      status: 'known'
      product: {
        id: number
        name: string
        stock: number
        category: Category
        slot: 'midi' | 'soir'
      }
      added: number
    }
  | {
      status: 'unknown'
      barcode: string
      suggestion: { name: string | null; brand: string | null; imageUrl: string | null; quantity: string | null } | null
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
        },
        added: existing.unitsPerPack,
      }
    }

    // Lookup Open Food Facts
    let suggestion: Extract<ScanResult, { status: 'unknown' }>['suggestion'] = null
    try {
      const res = await fetch(
        `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json?fields=product_name,product_name_fr,brands,image_front_url,quantity`,
        { headers: { 'User-Agent': 'repas-bebe/1.0 (homelab app)' } },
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

    return { status: 'unknown', barcode: code, suggestion }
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
      newProduct?: {
        name: string
        brand?: string
        imageUrl?: string
        category: Category
        slot: 'midi' | 'soir'
      }
    }) => data,
  )
  .handler(async ({ data }) => {
    let productId: number
    if (data.existingProductId) {
      productId = data.existingProductId
    } else if (data.newProduct) {
      const [p] = await db
        .insert(products)
        .values({
          name: data.newProduct.name,
          brand: data.newProduct.brand ?? null,
          imageUrl: data.newProduct.imageUrl ?? null,
          // Les pots du soir sont toujours végé
          category: data.newProduct.slot === 'soir' ? 'vege' : data.newProduct.category,
          slot: data.newProduct.slot,
          stock: 0,
        })
        .returning()
      productId = p.id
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

export const deleteProduct = createServerFn({ method: 'POST' })
  .validator((data: { productId: number }) => data)
  .handler(async ({ data }) => {
    await db.delete(products).where(eq(products.id, data.productId))
    return { ok: true }
  })
