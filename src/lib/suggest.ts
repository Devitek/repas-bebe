import type { MessageDescriptor } from '@lingui/core'
import { msg } from '@lingui/core/macro'
import type { Category } from '../db/schema'

/** `matched` : ce qui a été reconnu dans le nom, à afficher avec `i18n._(…)`. */
export type Suggestion = { category: Category; slot: 'midi' | 'soir'; matched: MessageDescriptor | null }

// Mots-clés → catégorie (ordre = priorité). Insensible à la casse et aux accents.
const KEYWORDS: [RegExp, Category][] = [
  [/\bcanards?\b/, 'canard'],
  [/\bpoulets?\b/, 'poulet'],
  [/\bdindes?\b|\bdindonneaux?\b/, 'dinde'],
  [/\bboeufs?\b/, 'boeuf'],
  [/\bveaux?\b/, 'veau'],
  [/\bporcs?\b|\bjambons?\b/, 'porc'],
  [/\bagneaux?\b/, 'agneau'],
  [/\bpoissons?\b|\bcolins?\b|\bsaumons?\b|\bcabillauds?\b|\bmerlus?\b|\blieu\b|\bthons?\b|\bsoles?\b|\bdorades?\b|\bmerlans?\b/, 'poisson'],
]

const SOIR = /\b(repas|menus?|d[iî]ners?|douceurs?)\s+(du\s+)?soir\b|\bdu\s+soir\b/

export function normalize(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/œ/g, 'oe')
}

// « N x Q unité » n'importe où dans la quantité OFF, y compris entre
// parenthèses : « 400 g (2 x 200 g) », « 380 g (2 x 190 g) », « 2x200g ».
const PACK = /(\d{1,2})\s*[x×*]\s*(\d+(?:[.,]\d+)?)\s*(g|kg|ml|cl|l)\b/

// Devine le nombre de pots dans le pack depuis la quantité OFF
// (ex. « 2 x 200 g », « 2x200g », « 200 g x 2 », « 400 g (2 x 200 g) »).
export function suggestUnits(quantity: string | null | undefined): number {
  if (!quantity) return 1
  const q = quantity.toLowerCase()
  const pack = q.match(PACK)
  if (pack) return clampUnits(Number(pack[1]))
  const leading = q.match(/^\s*(\d{1,2})\s*[x×*]/)
  if (leading) return clampUnits(Number(leading[1]))
  const trailing = q.match(/[x×*]\s*(\d{1,2})\s*$/)
  if (trailing) return clampUnits(Number(trailing[1]))
  return 1
}

// Contenance d'un pot depuis la quantité OFF : « 2 x 200 g » → « 200 g »,
// « 200g » → « 200 g ». Inconnue si la quantité ne décrit pas un pot.
export function unitSizeFrom(quantity: string | null | undefined): string | null {
  if (!quantity) return null
  const q = quantity.toLowerCase()
  // Pack : la contenance d'un pot est celle de « N x Q », pas le total
  const pack = q.match(PACK)
  const m = pack ? [pack[0], pack[2], pack[3]] : q.match(/(\d+(?:[.,]\d+)?)\s*(g|kg|ml|cl|l)\b/)
  if (!m) return null
  const value = Number(m[1].replace(',', '.'))
  if (!Number.isFinite(value) || value <= 0) return null
  return `${m[1].replace('.', ',')} ${m[2]}`
}

function clampUnits(n: number): number {
  return Number.isFinite(n) && n >= 1 && n <= 12 ? n : 1
}

// Devine catégorie et créneau à partir du nom du produit (Open Food Facts).
// Les pots du soir sont toujours végé.
export function suggestFromName(name: string | null | undefined): Suggestion {
  const n = normalize(name ?? '')
  if (SOIR.test(n)) return { category: 'vege', slot: 'soir', matched: msg`mention « du soir »` }
  for (const [re, category] of KEYWORDS) {
    const m = n.match(re)
    if (m) {
      const word = m[0]
      return { category, slot: 'midi', matched: msg`« ${word} »` }
    }
  }
  return { category: 'vege', slot: 'midi', matched: null }
}

// Âge recommandé d'un pot, en mois, d'après Open Food Facts : catégorie
// « en:from-8-months », ou nom du produit (« dès 8 mois », « à partir de
// 12 mois », « 8 m+ »). Inconnu : null (le pot reste proposé).
export function suggestMinAge(name: string | null | undefined, tags: readonly string[] = []): number | null {
  for (const tag of tags) {
    const m = tag.match(/^en:from-(\d{1,2})-months?$/)
    if (m) return clampAge(Number(m[1]))
  }
  const n = normalize(name ?? '')
  const m =
    n.match(/\b(?:des|a partir de|from)\s*(\d{1,2})\s*(?:mois|months?)\b/) ?? n.match(/\b(\d{1,2})\s*m\s*\+/)
  return m ? clampAge(Number(m[1])) : null
}

function clampAge(n: number): number | null {
  return Number.isInteger(n) && n >= 1 && n <= 48 ? n : null
}
