import type { I18n } from '@lingui/core'
import { msg, plural } from '@lingui/core/macro'
import { CATEGORY } from '../../lib/categories'
import { DOCS_URL, REPO_URL } from '../../lib/project'
import type { Category } from '../../db/schema'
import type { listShareCorrections } from '../../server/share'

// « Partager mes corrections » : types et libellés communs (liste, détail, envoi).

export type ShareList = Extract<Awaited<ReturnType<typeof listShareCorrections>>, { ready: true }>
export type ShareItem = ShareList['items'][number]
export type ShareField = ShareItem['fields'][number]
export type ShareGroup = ShareItem['group']

/** Une puce de résumé : texte et style. */
export type Chip = { key: string; text: string; kind: 'neutre' | 'soir' | 'cat' | 'alerte'; category?: Category }

const isCategory = (v: unknown): v is Category => typeof v === 'string' && v in CATEGORY

/** « 1 pot » / « pack de 2 » */
export function unitsLabel(i18n: I18n, units: number): string {
  return i18n._(msg({ message: plural(units, { one: '# pot', other: 'pack de #' }) }))
}

/** « dès 15 mois » */
export function ageFrom(i18n: I18n, months: number): string {
  return i18n._(msg({ message: plural(months, { one: 'dès # mois', other: 'dès # mois' }) }))
}

/** « pot + pack de 2 » : les codes réunis d'un produit. */
export function linkedLabel(i18n: I18n, units: number[]): string {
  return units
    .map((u) => (u === 1 ? i18n._(msg`pot`) : unitsLabel(i18n, u)))
    .join(' + ')
}

/** Titre d'un champ (carte du détail). */
export function fieldTitle(i18n: I18n, f: ShareField): string {
  switch (f.field) {
    case 'name':
      return i18n._(msg`Nom`)
    case 'brand':
      return i18n._(msg`Marque`)
    case 'category':
      return i18n._(msg`Catégorie`)
    case 'slot':
      return i18n._(msg`Créneau`)
    case 'unitSize':
      return i18n._(msg`Contenance`)
    case 'minAgeMonths':
      return i18n._(msg`Âge recommandé`)
    case 'units': {
      const code = f.code ?? ''
      return i18n._(msg`Pots du code ${code}`)
    }
    case 'linked':
      return i18n._(msg`Pot et pack`)
  }
}

/** Valeur lisible d'un champ (null : « non renseigné »). */
export function fieldValue(i18n: I18n, f: ShareField, value: string | number | null, units?: number[]): string {
  if (value === null || value === '') {
    if (f.field === 'linked') return i18n._(msg`produits séparés`)
    return i18n._(msg`non renseigné`)
  }
  switch (f.field) {
    case 'category':
      return isCategory(value) ? i18n._(CATEGORY[value].label) : String(value)
    case 'slot':
      return value === 'soir' ? i18n._(msg`Soir`) : i18n._(msg`Midi`)
    case 'minAgeMonths':
      return ageFrom(i18n, Number(value))
    case 'units':
      return unitsLabel(i18n, Number(value))
    case 'linked':
      return units && units.length > 1 ? linkedLabel(i18n, units) : i18n._(msg`réunis`)
    default:
      return String(value)
  }
}

const same = (a: unknown, b: unknown) =>
  typeof a === 'string' && typeof b === 'string'
    ? a.trim().toLocaleLowerCase() === b.trim().toLocaleLowerCase()
    : a === b

/** Le champ diffère de la base partagée (qui a une valeur). */
export function conflicts(f: ShareField): boolean {
  return f.shared !== null && !same(f.shared, f.mine)
}

/** Le champ est déjà dans la base partagée, à l'identique. */
export function sameAsShared(f: ShareField): boolean {
  return f.shared !== null && same(f.shared, f.mine)
}

/** Puces de résumé d'une correction (40d) : mots courts, en minuscules. */
export function chipsOf(i18n: I18n, item: ShareItem): Chip[] {
  const lower = (s: string) => s.toLocaleLowerCase(i18n.locale)
  const units = item.entry.codes.map((c) => c.units)
  const linked = item.fields.some((f) => f.field === 'linked')
  const chips: Chip[] = []
  const seen = new Set<string>()
  const push = (c: Chip) => {
    if (seen.has(c.text)) return
    seen.add(c.text)
    chips.push(c)
  }
  for (const f of item.fields) {
    switch (f.field) {
      case 'name':
        push({ key: 'name', text: i18n._(msg`nom`), kind: 'neutre' })
        break
      case 'brand':
        push({ key: 'brand', text: i18n._(msg`marque`), kind: 'neutre' })
        break
      case 'slot':
        push({
          key: 'slot',
          text: f.mine === 'soir' ? i18n._(msg`soir`) : i18n._(msg`midi`),
          kind: f.mine === 'soir' ? 'soir' : 'neutre',
        })
        break
      case 'category':
        if (isCategory(f.mine)) {
          push({ key: 'category', text: lower(i18n._(CATEGORY[f.mine].label)), kind: 'cat', category: f.mine })
        }
        break
      case 'minAgeMonths':
        push({ key: 'age', text: ageFrom(i18n, Number(f.mine)), kind: 'neutre' })
        break
      case 'unitSize':
        push({ key: 'size', text: String(f.mine), kind: 'neutre' })
        break
      case 'units':
        if (!linked) push({ key: `units-${f.code ?? ''}`, text: unitsLabel(i18n, Number(f.mine)), kind: 'neutre' })
        break
      case 'linked':
        push({ key: 'linked', text: linkedLabel(i18n, units), kind: 'neutre' })
        break
    }
  }
  // « ≠ la base dit dès 12 mois » (groupe « Différente de la base »)
  if (item.group === 'different') {
    for (const f of item.fields.filter(conflicts)) {
      const value = fieldValue(i18n, f, f.shared, units)
      push({ key: `conflict-${f.field}-${f.code ?? ''}`, text: i18n._(msg`≠ la base dit ${value}`), kind: 'alerte' })
    }
  }
  return chips
}

/** « 2 nov. » */
export function shortDate(i18n: I18n, iso: string): string {
  return new Intl.DateTimeFormat(i18n.locale, { day: 'numeric', month: 'short' }).format(new Date(iso))
}

/** « 12 décembre » */
export function longDate(i18n: I18n, iso: string): string {
  return new Intl.DateTimeFormat(i18n.locale, { day: 'numeric', month: 'long' }).format(new Date(iso))
}

/** Explorateur de la base partagée, sur le site (41a). */
export function exploreUrl(locale: string): string {
  return `${DOCS_URL}${locale === 'fr' ? 'fr/' : ''}shared-data/explore/`
}

// ---------- Envoi (40f) ----------

/** Au-delà, le lot ne passe plus dans l'adresse du formulaire GitHub. */
export const MAX_URL_LENGTH = 7500

/** Texte du lot : `{ "corrections": [entrées v1] }`. */
export function lotJson(items: ShareItem[], pretty = false): string {
  return JSON.stringify({ corrections: items.map((i) => i.entry) }, null, pretty ? 2 : undefined)
}

/**
 * Formulaire GitHub « lot » (.github/ISSUE_TEMPLATE/lot.yml), prérempli si le
 * lot tient dans l'adresse ; sinon formulaire vide (`fits: false`), le lot est
 * copié dans le presse-papiers. Titre en français, comme `correctionIssueUrl`.
 */
export function lotIssueUrl(items: ShareItem[]): { url: string; fits: boolean } {
  const params = new URLSearchParams({ template: 'lot.yml', title: `Lot de corrections (${items.length})` })
  const bare = `${REPO_URL}/issues/new?${params}`
  params.set('lot', lotJson(items))
  const full = `${REPO_URL}/issues/new?${params}`
  return full.length <= MAX_URL_LENGTH ? { url: full, fits: true } : { url: bare, fits: false }
}
