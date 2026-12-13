import type { Product } from '../db/schema'

// Produits fictifs pour les tests (aucune donnée réelle).
let nextId = 1

export function product(over: Partial<Product> & Pick<Product, 'name' | 'category'>): Product {
  return {
    id: over.id ?? nextId++,
    brand: null,
    imageUrl: null,
    unitSize: null,
    slot: 'midi',
    stock: 3,
    rating: null,
    inMenus: true,
    createdAt: new Date('2026-01-01T00:00:00Z'),
    ...over,
  }
}
