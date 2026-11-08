import type { ScanResult, listProducts } from '../../server/products'
import type { Category } from '../../db/schema'

export type KnownResult = Extract<ScanResult, { status: 'known' }>
export type UnknownResult = Extract<ScanResult, { status: 'unknown' }>
export type ProductRow = Awaited<ReturnType<typeof listProducts>>[number]

/** Enregistrement terminé (nouveau code) : carte « Nouveau produit enregistré ». */
export type SavedResult = {
  productId: number
  name: string
  brand: string | null
  stock: number
  added: number
  isNew: boolean
}

export type Slot = 'midi' | 'soir'
export type { Category }

/** « pot unitaire » / « pack de 2 » */
export function packLabel(units: number): string {
  return units > 1 ? `pack de ${units}` : 'pot unitaire'
}
