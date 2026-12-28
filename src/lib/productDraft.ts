// Brouillon de la fiche produit, et sa mise à jour quand la fiche se recharge.
import type { Category, Rating } from '../db/schema'
import { normalizeUnitSize } from './suggest'

export type ProductDraft = {
  name: string
  brand: string
  /** Contenance d'un pot, telle que saisie (« 200 g ») */
  unitSize: string
  slot: 'midi' | 'soir'
  /** Au soir, garde la catégorie du midi : voir `draftCategory` */
  category: Category
  stock: number
  units: Record<string, number>
  rating: Rating | null
  inMenus: boolean
  /** Âge recommandé en mois (null : inconnu) */
  minAge: number | null
  /** id de l'enfant → pot autorisé dans ses menus malgré l'âge */
  allowed: Record<number, boolean>
}

/** Catégorie affichée et enregistrée : le soir force Végétarien. */
export function draftCategory(d: Pick<ProductDraft, 'slot' | 'category'>): Category {
  return d.slot === 'soir' ? 'vege' : d.category
}

/**
 * La fiche s'est rechargée (enregistrement, fusion, code ajouté…) : ce que
 * l'utilisateur n'a pas modifié prend la nouvelle valeur, le reste est gardé.
 * `before` : valeurs d'origine avant le rechargement ; `after` : les nouvelles.
 */
export function rebaseDraft(draft: ProductDraft, before: ProductDraft, after: ProductDraft): ProductDraft {
  const pick = <T>(mine: T, old: T, fresh: T): T => (mine === old ? fresh : mine)
  // Espaces et écriture (« 200g ») ne comptent pas comme une modification
  const pickText = (mine: string, old: string, fresh: string, clean: (s: string) => unknown) =>
    clean(mine) === clean(old) || clean(mine) === clean(fresh) ? fresh : mine
  const trim = (s: string) => s.trim()

  const categoryUntouched = draft.category === before.category || draftCategory(draft) === before.category
  const kids = new Set([...Object.keys(draft.allowed), ...Object.keys(after.allowed)].map(Number))
  return {
    name: pickText(draft.name, before.name, after.name, trim),
    brand: pickText(draft.brand, before.brand, after.brand, trim),
    unitSize: pickText(draft.unitSize, before.unitSize, after.unitSize, normalizeUnitSize),
    slot: pick(draft.slot, before.slot, after.slot),
    // Pot du soir : sa catégorie est imposée, celle du midi reste en mémoire
    category: categoryUntouched && after.slot !== 'soir' ? after.category : draft.category,
    stock: pick(draft.stock, before.stock, after.stock),
    // Un code ajouté ou rattaché par une fusion n'est pas encore dans le brouillon
    units: Object.fromEntries(
      Object.entries(after.units).map(([code, n]) => [code, pick(draft.units[code] ?? before.units[code], before.units[code], n)]),
    ),
    rating: pick(draft.rating, before.rating, after.rating),
    inMenus: pick(draft.inMenus, before.inMenus, after.inMenus),
    minAge: pick(draft.minAge, before.minAge, after.minAge),
    allowed: Object.fromEntries([...kids].map((id) => [id, pick(!!draft.allowed[id], !!before.allowed[id], !!after.allowed[id])])),
  }
}
