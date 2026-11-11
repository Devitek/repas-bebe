import type { Rating } from '../db/schema'

// Note du pot : libellé, symbole, précision et couleurs (variables des tokens).
// « ♥ » est suivi de U+FE0E pour rester un symbole texte (jamais un émoji).
export type RatingStyle = { label: string; symbol: string; detail: string; bg: string; ink: string }

export const RATING: Record<Rating, RatingStyle> = {
  adore: {
    label: 'Adoré',
    symbol: '\u2665\uFE0E',
    detail: 'il en redemandait',
    bg: 'var(--succes-doux)',
    ink: 'var(--succes-texte)',
  },
  bof: {
    label: 'Bof',
    symbol: '~',
    detail: 'mangé sans enthousiasme',
    bg: 'var(--alerte-doux)',
    ink: 'var(--alerte-texte)',
  },
  pas_aime: {
    label: 'Pas aimé',
    symbol: '✕',
    detail: 'refusé, recraché',
    bg: 'var(--erreur-doux)',
    ink: 'var(--erreur)',
  },
}

export const RATING_ORDER: Rating[] = ['adore', 'bof', 'pas_aime']
