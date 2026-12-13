import type { SharedEntry } from './lib.mjs'

type Category = NonNullable<SharedEntry['category']>
export type OffProduct = {
  product_name?: string
  product_name_fr?: string
  brands?: string
  image_front_url?: string
  quantity?: string
  categories_tags?: string[]
}
export type OffValues = {
  name: string | null
  brand: string | null
  category: Category
  slot: 'midi' | 'soir'
  unitSize: string | null
  minAgeMonths: number | null
  units: number
}

export const OFF_USER_AGENT: string
export const OFF_FIELDS: string
export function normalize(s: string): string
export function guessFromName(name: string | null | undefined): {
  category: Category
  slot: 'midi' | 'soir'
  keyword: string | null
  evening: boolean
}
export function suggestUnits(quantity: string | null | undefined): number
export function unitSizeFrom(quantity: string | null | undefined): string | null
export function suggestMinAge(name: string | null | undefined, tags?: readonly string[]): number | null
export function offValues(product: OffProduct | null | undefined): OffValues
export function fetchOff(code: string, opts?: { timeoutMs?: number }): Promise<OffProduct | null>
export function normalizeUnitSize(input: string | null | undefined): string | null | undefined
