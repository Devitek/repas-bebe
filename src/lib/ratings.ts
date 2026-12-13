import type { MessageDescriptor } from '@lingui/core'
import { msg } from '@lingui/core/macro'
import type { Rating } from '../db/schema'

// Note du pot : libellé, symbole, précision et couleurs (variables des tokens).
// Libellé et précision sont des messages Lingui : `i18n._(RATING[r].label)`.
// « ♥ » est suivi de U+FE0E pour rester un symbole texte (jamais un émoji).
export type RatingStyle = { label: MessageDescriptor; symbol: string; detail: MessageDescriptor; bg: string; ink: string }

export const RATING: Record<Rating, RatingStyle> = {
  adore: {
    label: msg`Adoré`,
    symbol: '\u2665\uFE0E',
    detail: msg`il en redemandait`,
    bg: 'var(--succes-doux)',
    ink: 'var(--succes-texte)',
  },
  bof: {
    label: msg`Bof`,
    symbol: '~',
    detail: msg`mangé sans enthousiasme`,
    bg: 'var(--alerte-doux)',
    ink: 'var(--alerte-texte)',
  },
  pas_aime: {
    label: msg`Pas aimé`,
    symbol: '✕',
    detail: msg`refusé, recraché`,
    bg: 'var(--erreur-doux)',
    ink: 'var(--erreur)',
  },
}

export const RATING_ORDER: Rating[] = ['adore', 'bof', 'pas_aime']
