// Modèle de l'explorateur de la base partagée, calculé au build : une ligne
// par champ corrigé (avant = Open Food Facts lors de l'acceptation, après =
// base partagée), puces des cartes, liens. Le script client ne fait que
// filtrer, trier et afficher.

import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import type { SharedDataV2, SharedEntryV2 } from '../../../shared-data/lib.mjs'
import type { OffValues } from '../../../shared-data/off.mjs'

export type Lang = 'en' | 'fr'
export type RowType = 'add' | 'chg' | null
export type Row = {
  field: string
  label: string
  /** Code-barres concerné (nombre de pots) */
  code?: string
  /** Avant : valeur, absente d'OFF (`none`) ou inconnue (`unknown`, pas d'instantané) */
  before: string | null
  beforeKind: 'value' | 'none' | 'unknown'
  guess: boolean
  after: string
  type: RowType
  /** Open Food Facts dit désormais la même chose que la base */
  stale: boolean
  removeUrl?: string
  /** Valeur affichée dans le détail d'une carte, si différente de `after` */
  detail?: string
}
export type Chip = { cls: string; text: string }
export type Item = {
  id: number
  name: string
  brand: string | null
  codes: { code: string; units: number; jars: string; times: string | null }[]
  conf: number
  category: string | null
  slot: string | null
  rows: Row[]
  chips: Chip[]
  search: string
  offUrl: string
  reportUrl: string
}

const REPO = 'https://github.com/Devitek/repas-bebe'
const CATEGORY_CLASS: Record<string, string> = {
  vege: 'cat-vege',
  poisson: 'cat-poisson',
  boeuf: 'cat-rouge',
  veau: 'cat-rouge',
  agneau: 'cat-rouge',
  poulet: 'cat-volaille',
  dinde: 'cat-volaille',
  porc: 'cat-porc',
  canard: 'cat-canard',
  autre: 'cat-autre',
}
export const CATEGORY_ORDER = Object.keys(CATEGORY_CLASS)

const STRINGS = {
  en: {
    categories: {
      vege: 'Vegetarian',
      poisson: 'Fish',
      boeuf: 'Beef',
      veau: 'Veal',
      agneau: 'Lamb',
      poulet: 'Chicken',
      dinde: 'Turkey',
      porc: 'Pork / Ham',
      canard: 'Duck',
      autre: 'Other',
    } as Record<string, string>,
    fields: {
      name: 'Name',
      brand: 'Brand',
      category: 'Category',
      slot: 'Meal',
      unitSize: 'Jar size',
      minAgeMonths: 'Recommended age',
      units: 'Jars per barcode',
      linked: 'Jar and pack',
    } as Record<string, string>,
    lunch: 'Lunch',
    dinner: 'Dinner',
    fromMonths: (n: number) => `From ${n} months`,
    jars: (n: number) => (n > 1 ? `Pack of ${n} jars` : '1 jar'),
    separate: (n: number) => (n > 2 ? 'Separate products' : 'Two separate products'),
    one: 'One product',
    linked: (n: number) => (n > 1 ? `Linked as one product, pack of ${n}` : 'Linked as one product'),
    times: (n: number) => `× ${n} jars`,
    chipJar: (s: string) => `${s} jar`,
    chipPack: (n: number) => `Pack of ${n}`,
    barcode: (c: string) => `Barcode ${c}`,
    removeTitle: (name: string, field: string) => `Correction : ${name} (no longer needed: ${field})`,
  },
  fr: {
    categories: {
      vege: 'Végétarien',
      poisson: 'Poisson',
      boeuf: 'Bœuf',
      veau: 'Veau',
      agneau: 'Agneau',
      poulet: 'Poulet',
      dinde: 'Dinde',
      porc: 'Porc / Jambon',
      canard: 'Canard',
      autre: 'Autre',
    } as Record<string, string>,
    fields: {
      name: 'Nom',
      brand: 'Marque',
      category: 'Catégorie',
      slot: 'Repas',
      unitSize: 'Contenance',
      minAgeMonths: 'Âge recommandé',
      units: 'Pots par code-barres',
      linked: 'Pot et pack',
    } as Record<string, string>,
    lunch: 'Midi',
    dinner: 'Soir',
    fromMonths: (n: number) => `Dès ${n} mois`,
    jars: (n: number) => (n > 1 ? `Pack de ${n} pots` : '1 pot'),
    separate: (n: number) => (n > 2 ? 'Produits séparés' : 'Deux produits séparés'),
    one: 'Un seul produit',
    linked: (n: number) => (n > 1 ? `Réunis en un seul produit, pack de ${n}` : 'Réunis en un seul produit'),
    times: (n: number) => `× ${n} pots`,
    chipJar: (s: string) => `Pot de ${s}`,
    chipPack: (n: number) => `Pack de ${n}`,
    barcode: (c: string) => `Code-barres ${c}`,
    removeTitle: (name: string, field: string) => `Correction : ${name} (plus nécessaire : ${field})`,
  },
}

export function categoryLabel(lang: Lang, c: string): string {
  return STRINGS[lang].categories[c] ?? c
}

/** Texte comparable sans accents ni casse (recherche). */
export function normalize(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/œ/g, 'oe')
}

type Draft = { codes: { code: string; units: number }[]; name?: string | null; brand?: string | null; unitSize?: string | null; minAgeMonths?: number | null }

/** Formulaire GitHub « Correction de produit » prérempli (comme correctionIssueUrl de l'app). */
export function correctionUrl(p: Draft, title?: string): string {
  const params = new URLSearchParams({
    template: 'correction.yml',
    title: title ?? `Correction : ${p.name ?? p.codes[0]?.code ?? ''}`.trim(),
    codes: p.codes.map((c) => (c.units > 1 ? `${c.code} x${c.units}` : c.code)).join('\n'),
  })
  if (p.name) params.set('name', p.name)
  if (p.brand) params.set('brand', p.brand)
  if (p.unitSize) params.set('unit_size', p.unitSize)
  if (p.minAgeMonths) params.set('min_age', String(p.minAgeMonths))
  return `${REPO}/issues/new?${params}`
}

export type OffNow = { checkedAt: string; total: number; codes: Record<string, OffValues | null> }

/** Résultat du contrôle Open Food Facts fait avant le build (scripts/off-now.mjs), ou null. */
export function readOffNow(): OffNow | null {
  const file = resolve(process.cwd(), '.cache/off-now.json')
  if (!existsSync(file)) return null
  try {
    return JSON.parse(readFileSync(file, 'utf8')) as OffNow
  } catch {
    return null
  }
}

const SIMPLE = ['name', 'brand', 'category', 'slot', 'unitSize', 'minAgeMonths'] as const

export function buildItems(data: SharedDataV2, lang: Lang, offNow: OffNow | null): Item[] {
  const s = STRINGS[lang]
  const format = (field: string, v: unknown): string => {
    if (field === 'category') return categoryLabel(lang, String(v))
    if (field === 'slot') return v === 'soir' ? s.dinner : s.lunch
    if (field === 'minAgeMonths') return s.fromMonths(Number(v))
    return String(v)
  }

  return data.products.map((entry: SharedEntryV2, id) => {
    const off = entry.off
    // Ce qu'OFF dit maintenant : premier code lu dont la fiche existe (comme l'instantané)
    const nowFirst = offNow ? (entry.codes.map((c) => offNow.codes[c.code]).find(Boolean) ?? null) : null
    const name = entry.name ?? nowFirst?.name ?? off?.name ?? s.barcode(entry.codes[0].code)
    const brand = entry.brand ?? nowFirst?.brand ?? off?.brand ?? null
    const rows: Row[] = []
    const removeUrl = (field: string) =>
      correctionUrl({ codes: entry.codes }, s.removeTitle(name, s.fields[field]))

    for (const k of SIMPLE) {
      const after = entry[k]
      if (after === undefined) continue
      const known = off !== undefined && k in off
      const before = known ? (off as Record<string, unknown>)[k] : undefined
      if (known && before === after) continue // pas une modification
      const guessed = k === 'category' || k === 'slot'
      rows.push({
        field: k,
        label: s.fields[k],
        before: known && before !== null ? format(k, before) : null,
        beforeKind: !known ? 'unknown' : before === null ? 'none' : 'value',
        guess: known && before !== null && guessed,
        after: format(k, after),
        type: !known ? null : before === null ? 'add' : 'chg',
        stale: nowFirst !== null && nowFirst[k] === after,
        removeUrl: undefined,
      })
    }
    for (const c of entry.codes) {
      const offUnits = off ? (off.units?.[c.code] ?? c.units) : undefined
      if (off ? offUnits === c.units : c.units === 1) continue
      const now = offNow?.codes[c.code]
      rows.push({
        field: 'units',
        label: s.fields.units,
        code: c.code,
        before: off ? s.jars(offUnits as number) : null,
        beforeKind: off ? 'value' : 'unknown',
        guess: false,
        after: s.jars(c.units),
        type: off ? 'chg' : null,
        stale: !!now && now.units === c.units,
      })
    }
    if (entry.codes.length > 1 && (!off || off.separate)) {
      rows.push({
        field: 'linked',
        label: s.fields.linked,
        before: off ? s.separate(entry.codes.length) : null,
        beforeKind: off ? 'value' : 'unknown',
        guess: false,
        after: s.one,
        type: off ? 'chg' : null,
        stale: false,
        detail: s.linked(Math.max(...entry.codes.map((c) => c.units))),
      })
    }
    for (const r of rows) if (r.stale) r.removeUrl = removeUrl(r.field)

    const chips: Chip[] = []
    for (const r of rows) {
      if (r.field === 'name' || r.field === 'brand') chips.push({ cls: '', text: r.label })
      else if (r.field === 'category') chips.push({ cls: CATEGORY_CLASS[entry.category!] ?? '', text: r.after })
      else if (r.field === 'slot') chips.push({ cls: entry.slot === 'soir' ? 'soir' : '', text: r.after })
      else if (r.field === 'unitSize') chips.push({ cls: '', text: s.chipJar(entry.unitSize!) })
      else if (r.field === 'minAgeMonths') chips.push({ cls: '', text: r.after })
    }
    if (rows.some((r) => r.field === 'units' || r.field === 'linked')) {
      const max = Math.max(...entry.codes.map((c) => c.units))
      chips.push({ cls: '', text: max > 1 ? s.chipPack(max) : s.fields.linked })
    }

    return {
      id,
      name,
      brand,
      codes: entry.codes.map((c) => ({ ...c, jars: s.jars(c.units), times: c.units > 1 ? s.times(c.units) : null })),
      conf: entry.confirmations,
      category: entry.category ?? null,
      slot: entry.slot ?? null,
      rows,
      chips,
      search: normalize([name, brand ?? '', ...entry.codes.map((c) => c.code)].join(' ')),
      offUrl: `https://world.openfoodfacts.org/product/${entry.codes[0].code}`,
      reportUrl: correctionUrl({
        codes: entry.codes,
        name: entry.name,
        brand: entry.brand,
        unitSize: entry.unitSize,
        minAgeMonths: entry.minAgeMonths,
      }),
    }
  })
}
