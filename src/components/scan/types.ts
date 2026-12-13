import type { I18n } from '@lingui/core'
import { msg, plural } from '@lingui/core/macro'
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
export function packLabel(i18n: I18n, units: number): string {
  return i18n._(msg({ message: plural(units, { one: 'pot unitaire', other: 'pack de #' }) }))
}
