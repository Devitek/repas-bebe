import { describe, expect, it } from 'vitest'
import { draftCategory, rebaseDraft } from './productDraft'
import type { ProductDraft } from './productDraft'

const before: ProductDraft = {
  name: 'Purée Acme carottes',
  brand: 'Acme Bébé',
  unitSize: '200 g',
  slot: 'midi',
  category: 'boeuf',
  stock: 5,
  units: { '3000000000014': 1 },
  rating: null,
  inMenus: true,
  minAge: 6,
  allowed: { 1: true },
}

describe('rebaseDraft', () => {
  it('prend toutes les nouvelles valeurs quand rien n’a été modifié', () => {
    const after: ProductDraft = {
      name: 'Autre nom',
      brand: '',
      unitSize: '130 g',
      slot: 'midi',
      category: 'poulet',
      stock: 8,
      units: { '3000000000014': 2, '3000000000021': 4 },
      rating: 'adore',
      inMenus: false,
      minAge: null,
      allowed: { 2: true },
    }
    expect(rebaseDraft(before, before, after)).toEqual({ ...after, allowed: { 1: false, 2: true } })
  })

  it('garde ce qui est en cours de saisie et met le reste à jour', () => {
    const draft = { ...before, name: 'Nom en cours', stock: 3 }
    const after = { ...before, name: 'Nom changé ailleurs', stock: 8, rating: 'bof' as const }
    expect(rebaseDraft(draft, before, after)).toEqual({ ...after, name: 'Nom en cours', stock: 3 })
  })

  it('traite les pots code par code', () => {
    const old = { ...before, units: { a: 1, b: 1, c: 1 } }
    const draft = { ...old, units: { a: 2, b: 1, c: 1 } }
    const after = { ...old, units: { a: 1, b: 3, d: 4 } }
    expect(rebaseDraft(draft, old, after).units).toEqual({ a: 2, b: 3, d: 4 })
  })

  it("traite les autorisations d'âge enfant par enfant", () => {
    const draft = { ...before, allowed: { 1: false } }
    const after = { ...before, allowed: { 1: true, 2: true } }
    expect(rebaseDraft(draft, before, after).allowed).toEqual({ 1: false, 2: true })
  })

  it('après un enregistrement, prend la forme enregistrée des textes', () => {
    const draft = { ...before, name: 'Nouveau nom ', unitSize: '130g' }
    const after = { ...before, name: 'Nouveau nom', unitSize: '130 g' }
    expect(rebaseDraft(draft, before, after)).toEqual(after)
  })

  it('retient la catégorie du midi quand le pot passe au soir', () => {
    const saved = { ...before, slot: 'soir' as const, category: 'vege' as const }
    const evening = rebaseDraft({ ...before, slot: 'soir' }, before, saved)
    expect([evening.slot, draftCategory(evening), evening.category]).toEqual(['soir', 'vege', 'boeuf'])
    // Reclassé au midi depuis un autre téléphone : sa catégorie l'emporte
    const moved = { ...before, category: 'poulet' as const }
    expect(rebaseDraft(evening, saved, moved)).toMatchObject({ slot: 'midi', category: 'poulet' })
  })
})
