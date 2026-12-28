import { eq } from 'drizzle-orm'
import { db } from '../db'
import { barcodes, childProducts, children, products } from '../db/schema'

// Données fictives écrites dans la base de test.

export async function addChild(name = 'Lou') {
  const [child] = await db.insert(children).values({ name }).returning()
  return child
}

export async function addProduct(values: Partial<typeof products.$inferInsert> = {}, codes: string[] = []) {
  const [product] = await db
    .insert(products)
    .values({ name: 'Purée Acme carottes', category: 'boeuf', slot: 'midi', stock: 1, ...values })
    .returning()
  if (codes.length > 0) await db.insert(barcodes).values(codes.map((code) => ({ code, productId: product.id })))
  return product
}

export async function getProduct(id: number) {
  const [product] = await db.select().from(products).where(eq(products.id, id))
  return product
}

export const getPrefs = (productId: number) =>
  db.select().from(childProducts).where(eq(childProducts.productId, productId)).orderBy(childProducts.childId)
