// Déductions faites depuis Open Food Facts. La logique vit dans
// shared-data/off.mjs (partagée avec l'action GitHub et le site) ; ce module
// ajoute les textes affichés dans l'app (traduits).
import type { MessageDescriptor } from '@lingui/core'
import { msg } from '@lingui/core/macro'
import type { Category } from '../db/schema'
import { guessFromName } from '../../shared-data/off.mjs'

export { normalize, normalizeUnitSize, suggestMinAge, suggestUnits, unitSizeFrom } from '../../shared-data/off.mjs'

/** `matched` : ce qui a été reconnu dans le nom, à afficher avec `i18n._(…)`. */
export type Suggestion = { category: Category; slot: 'midi' | 'soir'; matched: MessageDescriptor | null }

// Devine catégorie et créneau à partir du nom du produit (Open Food Facts).
// Les pots du soir sont toujours végé.
export function suggestFromName(name: string | null | undefined): Suggestion {
  const g = guessFromName(name)
  if (g.evening) return { category: g.category, slot: g.slot, matched: msg`mention « du soir »` }
  if (g.keyword) {
    const word = g.keyword
    return { category: g.category, slot: g.slot, matched: msg`« ${word} »` }
  }
  return { category: g.category, slot: g.slot, matched: null }
}
