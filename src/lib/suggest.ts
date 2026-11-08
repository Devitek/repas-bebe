import type { Category } from '../db/schema'

export type Suggestion = { category: Category; slot: 'midi' | 'soir'; matched: string | null }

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

function normalize(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/œ/g, 'oe')
}

// Devine catégorie et créneau à partir du nom du produit (Open Food Facts).
// Les pots du soir sont toujours végé.
export function suggestFromName(name: string | null | undefined): Suggestion {
  const n = normalize(name ?? '')
  if (SOIR.test(n)) return { category: 'vege', slot: 'soir', matched: 'mention « du soir »' }
  for (const [re, category] of KEYWORDS) {
    const m = n.match(re)
    if (m) return { category, slot: 'midi', matched: `« ${m[0]} »` }
  }
  return { category: 'vege', slot: 'midi', matched: null }
}
