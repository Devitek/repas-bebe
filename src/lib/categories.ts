import type { Category } from '../db/schema'

// Correspondance unique code interne → libellé et couleurs du badge.
// Libellés : docs/design/design_handoff_repas_bebe/tokens.json → category.
// Couleurs : variables de tokens.css (--cat-*), jamais de valeurs en dur.

export type CategoryStyle = { label: string; bg: string; ink: string }

export const CATEGORY: Record<Category, CategoryStyle> = {
  vege: { label: 'Végétarien', bg: 'var(--cat-vege-bg)', ink: 'var(--cat-vege)' },
  poisson: { label: 'Poisson', bg: 'var(--cat-poisson-bg)', ink: 'var(--cat-poisson)' },
  boeuf: { label: 'Bœuf', bg: 'var(--cat-rouge-bg)', ink: 'var(--cat-rouge)' },
  veau: { label: 'Veau', bg: 'var(--cat-rouge-bg)', ink: 'var(--cat-rouge)' },
  agneau: { label: 'Agneau', bg: 'var(--cat-rouge-bg)', ink: 'var(--cat-rouge)' },
  poulet: { label: 'Poulet', bg: 'var(--cat-volaille-bg)', ink: 'var(--cat-volaille)' },
  dinde: { label: 'Dinde', bg: 'var(--cat-volaille-bg)', ink: 'var(--cat-volaille)' },
  porc: { label: 'Porc / Jambon', bg: 'var(--cat-porc-bg)', ink: 'var(--cat-porc)' },
  canard: { label: 'Canard', bg: 'var(--cat-canard-bg)', ink: 'var(--cat-canard)' },
  autre: { label: 'Autre', bg: 'var(--cat-autre-bg)', ink: 'var(--cat-autre)' },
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

export function categoryLabel(code: string | null | undefined): string {
  return code && code in CATEGORY ? CATEGORY[code as Category].label : 'Autre'
}

export const SLOT_LABEL = { midi: 'Midi', soir: 'Soir' } as const
