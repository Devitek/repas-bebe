export type SharedCode = { code: string; units: number }
export type SharedEntry = {
  codes: SharedCode[]
  name?: string
  brand?: string
  category?: 'vege' | 'poisson' | 'boeuf' | 'veau' | 'agneau' | 'poulet' | 'dinde' | 'porc' | 'canard' | 'autre'
  slot?: 'midi' | 'soir'
  unitSize?: string
  /** Âge recommandé, en mois (« dès 8 mois » : 8) */
  minAgeMonths?: number
}
export type SharedData = { version: 1; products: SharedEntry[] }

export const CATEGORIES: string[]
export const SLOTS: string[]
export const ISSUE_LABELS: Record<'codes' | 'name' | 'brand' | 'category' | 'slot' | 'unitSize' | 'minAgeMonths', string>
export const ISSUE_CATEGORY_CHOICES: Record<string, string>
export const ISSUE_SLOT_CHOICES: Record<string, string>
export function isValidEan(code: string): boolean
export function validate(data: unknown): string[]
export function indexByCode(data: SharedData | null | undefined): Map<string, { entry: SharedEntry; units: number }>
export function parseIssue(body: string): SharedEntry
export function applyEntry(data: SharedData, entry: SharedEntry): SharedData
export function serialize(data: SharedData): string

export type SharedOff = {
  name?: string | null
  brand?: string | null
  category?: string | null
  slot?: 'midi' | 'soir' | null
  unitSize?: string | null
  minAgeMonths?: number | null
  units?: Record<string, number>
  separate?: boolean
}
export type SharedEntryV2 = SharedEntry & { confirmations: number; off?: SharedOff }
export type SharedDataV2 = { version: 2; updated?: string; products: SharedEntryV2[] }
export type LotReport = {
  added: string[]
  confirmed: string[]
  completed: string[]
  conflicts: { label: string; codes: string[]; conflicts: { field: string; current: unknown; proposed: unknown }[] }[]
}
export function toV1(data: SharedData | SharedDataV2): SharedData
export function toV2(data: SharedData | SharedDataV2, updated?: string): SharedDataV2
export function snapshotFor(entry: SharedEntry, offByCode: Map<string, unknown>): SharedOff | undefined
export function applyLot(
  data: SharedDataV2,
  entries: SharedEntry[],
  offByCode?: Map<string, unknown>,
): { data: SharedDataV2; report: LotReport }
export function parseLot(text: string): SharedEntry[]
export function lotReport(report: LotReport): string
export function lotFromIssue(body: string): SharedEntry[] | null
