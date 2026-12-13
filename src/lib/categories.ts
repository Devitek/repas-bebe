import type { MessageDescriptor } from '@lingui/core'
import { msg } from '@lingui/core/macro'
import type { Category } from '../db/schema'

// Correspondance unique code interne → libellé et couleurs du badge.
// Le libellé est un message Lingui : l'afficher avec `i18n._(CATEGORY[c].label)`.
// Libellés : docs/design/design_handoff_repas_bebe/tokens.json → category.
// Couleurs : variables de tokens.css (--cat-*), jamais de valeurs en dur.

export type CategoryStyle = { label: MessageDescriptor; bg: string; ink: string }

export const CATEGORY: Record<Category, CategoryStyle> = {
  vege: { label: msg`Végétarien`, bg: 'var(--cat-vege-bg)', ink: 'var(--cat-vege)' },
  poisson: { label: msg`Poisson`, bg: 'var(--cat-poisson-bg)', ink: 'var(--cat-poisson)' },
  boeuf: { label: msg`Bœuf`, bg: 'var(--cat-rouge-bg)', ink: 'var(--cat-rouge)' },
  veau: { label: msg`Veau`, bg: 'var(--cat-rouge-bg)', ink: 'var(--cat-rouge)' },
  agneau: { label: msg`Agneau`, bg: 'var(--cat-rouge-bg)', ink: 'var(--cat-rouge)' },
  poulet: { label: msg`Poulet`, bg: 'var(--cat-volaille-bg)', ink: 'var(--cat-volaille)' },
  dinde: { label: msg`Dinde`, bg: 'var(--cat-volaille-bg)', ink: 'var(--cat-volaille)' },
  porc: { label: msg`Porc / Jambon`, bg: 'var(--cat-porc-bg)', ink: 'var(--cat-porc)' },
  canard: { label: msg`Canard`, bg: 'var(--cat-canard-bg)', ink: 'var(--cat-canard)' },
  autre: { label: msg`Autre`, bg: 'var(--cat-autre-bg)', ink: 'var(--cat-autre)' },
}

// Ordre d'affichage dans les sélecteurs
export const CATEGORY_ORDER: Category[] = [
  'vege',
  'poisson',
  'boeuf',
  'veau',
  'agneau',
  'poulet',
  'dinde',
  'porc',
  'canard',
  'autre',
]
