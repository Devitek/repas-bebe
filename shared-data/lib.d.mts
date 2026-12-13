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
