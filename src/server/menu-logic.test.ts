import { describe, expect, it } from 'vitest'
import {
  SIMILAR,
  addDays,
  generateWeekPlan,
  groupOf,
  lunchTargets,
  mondayOf,
  planCost,
  rankAlternatives,
  ratingBonus,
  seededRng,
  similarity,
  suitsAge,
} from './menu-logic'
import { product } from '../test/fixtures'
import { createI18n } from '../lib/i18n'
import type { ChildProduct } from '../db/schema'

const varied = (): ChildProduct[] => [
  product({ id: 1, name: 'Poulet et carottes', category: 'poulet', stock: 5 }),
  product({ id: 2, name: 'Bœuf et panais', category: 'boeuf', stock: 5 }),
  product({ id: 3, name: 'Veau et courgettes', category: 'veau', stock: 5 }),
  product({ id: 4, name: 'Cabillaud et riz', category: 'poisson', stock: 5 }),
  product({ id: 5, name: 'Saumon et brocolis', category: 'poisson', stock: 5 }),
  product({ id: 6, name: 'Ratatouille et quinoa', category: 'vege', stock: 5 }),
  product({ id: 7, name: 'Lentilles et potiron', category: 'vege', stock: 5 }),
]
const evening = (): ChildProduct[] =>
  [1, 2, 3, 4].map((i) => product({ id: 100 + i, name: `Douceur du soir ${i}`, category: 'vege', slot: 'soir', stock: 3 }))

describe('dates', () => {
  it('mondayOf ramène au lundi de la semaine (dimanche compris)', () => {
    expect(mondayOf(new Date(2026, 10, 15))).toBe('2026-11-09') // dimanche
    expect(mondayOf(new Date(2026, 10, 9))).toBe('2026-11-09') // lundi
  })
  it('addDays traverse les mois', () => {
    expect(addDays('2026-11-30', 1)).toBe('2026-12-01')
  })
})

describe('similarity', () => {
  it('reconnaît deux bolognaises comme des plats proches', () => {
    const a = product({ name: 'Légumes et pâtes façon bolognaise', category: 'boeuf' })
    const b = product({ name: 'Pâtes bolognaises végétales', category: 'vege' })
    expect(similarity(a, b)).toBeGreaterThanOrEqual(SIMILAR)
  })
  it('distingue des plats différents', () => {
    const a = product({ name: 'Poulet et carottes', category: 'poulet' })
    const b = product({ name: 'Cabillaud et riz', category: 'poisson' })
    expect(similarity(a, b)).toBeLessThan(SIMILAR)
  })
})

describe('generateWeekPlan', () => {
  it('respecte la rotation du midi : 3 viandes, 2 poissons, 2 végé, sans enchaînement', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const { lunch } = generateWeekPlan(varied(), evening(), seededRng(seed), 80)
      const groups = lunch.map((p) => groupOf(p!.category))
      expect(groups.filter((g) => g === 'viande')).toHaveLength(3)
      expect(groups.filter((g) => g === 'poisson')).toHaveLength(2)
      expect(groups.filter((g) => g === 'vege')).toHaveLength(2)
      for (let d = 1; d < 7; d++) {
        const same = groups[d] === groups[d - 1] && (groups[d] !== 'viande' || lunch[d]!.category === lunch[d - 1]!.category)
        expect(same).toBe(false)
      }
    }
  })

  it('ne prévoit jamais plus de pots que le stock', () => {
    const midi = varied().map((p) => ({ ...p, stock: 1 }))
    const { lunch, dinner } = generateWeekPlan(midi, evening(), seededRng(3), 80)
    const used = new Map<number, number>()
    for (const p of [...lunch, ...dinner.map((d) => d.product)]) if (p) used.set(p.id, (used.get(p.id) ?? 0) + 1)
    for (const p of [...midi, ...evening()]) expect(used.get(p.id) ?? 0).toBeLessThanOrEqual(p.stock)
  })

  it('le soir : uniquement des pots du soir, puis repli sur un pot végé du midi', () => {
    const soir = [product({ id: 200, name: 'Douceur du soir', category: 'vege', slot: 'soir', stock: 2 })]
    const { dinner } = generateWeekPlan(varied(), soir, seededRng(1), 80)
    const fallbacks = dinner.filter((d) => d.fallback)
    expect(dinner.filter((d) => d.product?.id === 200)).toHaveLength(2)
    expect(fallbacks.length).toBeGreaterThan(0)
    for (const f of fallbacks) expect(f.product!.category).toBe('vege')
  })

  it('jamais le même pot deux soirs de suite quand il y a le choix', () => {
    for (let seed = 1; seed <= 10; seed++) {
      const { dinner } = generateWeekPlan(varied(), evening(), seededRng(seed), 80)
      for (let d = 1; d < 7; d++) expect(dinner[d].product?.id).not.toBe(dinner[d - 1].product?.id)
    }
  })
})

describe('note du pot', () => {
  it('« Adoré » favorisé, « Pas aimé » pénalisé', () => {
    expect(ratingBonus(product({ name: 'a', category: 'vege', rating: 'adore' }))).toBeGreaterThan(0)
    expect(ratingBonus(product({ name: 'b', category: 'vege', rating: 'pas_aime' }))).toBeLessThan(0)
    expect(ratingBonus(product({ name: 'c', category: 'vege' }))).toBe(0)
  })

  it('un pot « Pas aimé » rend la semaine plus coûteuse', () => {
    const { lunch, dinner } = generateWeekPlan(varied(), evening(), seededRng(5), 80)
    const disliked = lunch.map((p) => (p ? { ...p, rating: 'pas_aime' as const } : p))
    expect(planCost(disliked, dinner)).toBeGreaterThan(planCost(lunch, dinner))
  })
})

describe('rankAlternatives', () => {
  const i18n = createI18n('fr')
  const plan = { midi: Array<ChildProduct | null>(7).fill(null), soir: Array<ChildProduct | null>(7).fill(null) }

  it('classe « Adoré » devant et « Pas aimé » derrière', () => {
    const candidates = [
      product({ id: 1, name: 'Poulet', category: 'poulet', rating: 'pas_aime' }),
      product({ id: 2, name: 'Veau', category: 'veau' }),
      product({ id: 3, name: 'Bœuf', category: 'boeuf', rating: 'adore' }),
    ].map((p) => ({ product: p, available: 3 }))
    const ranked = rankAlternatives({ slot: 'midi', dayIndex: 3, plan, candidates, currentId: null })
    expect(ranked.map((a) => a.product.id)).toEqual([3, 2, 1])
  })

  it('le soir accepte les pots du soir et les végé du midi (signalés)', () => {
    const candidates = [
      product({ id: 1, name: 'Poulet', category: 'poulet' }),
      product({ id: 2, name: 'Ratatouille', category: 'vege' }),
      product({ id: 3, name: 'Douceur du soir', category: 'vege', slot: 'soir' }),
    ].map((p) => ({ product: p, available: 2 }))
    const ranked = rankAlternatives({ slot: 'soir', dayIndex: 0, plan, candidates, currentId: null })
    expect(ranked.map((a) => a.product.id)).toEqual([3, 2])
    expect(ranked[1].notes.map((n) => i18n._(n))).toContain('pot du midi')
  })

  it('exclut le pot actuel et les pots sans stock disponible', () => {
    const candidates = [
      { product: product({ id: 1, name: 'Poulet', category: 'poulet' }), available: 0 },
      { product: product({ id: 2, name: 'Veau', category: 'veau' }), available: 2 },
    ]
    const ranked = rankAlternatives({ slot: 'midi', dayIndex: 0, plan, candidates, currentId: 2 })
    expect(ranked).toHaveLength(0)
  })

  it('signale un pot déjà prévu dans la semaine', () => {
    const veau = product({ id: 2, name: 'Veau', category: 'veau' })
    const used = { midi: [veau, ...Array<ChildProduct | null>(6).fill(null)], soir: Array<ChildProduct | null>(7).fill(null) }
    const ranked = rankAlternatives({ slot: 'midi', dayIndex: 4, plan: used, candidates: [{ product: veau, available: 2 }], currentId: null })
    expect(ranked[0].notes.map((n) => i18n._(n))).toContain('déjà 1× cette semaine')
  })
})

describe('âge des pots', () => {
  const lunch = (over: Partial<ChildProduct> & Pick<ChildProduct, 'name' | 'category'>) => product({ slot: 'midi', ...over })
  it('suitsAge : âge inconnu, adapté ou autorisé', () => {
    expect(suitsAge(lunch({ name: 'A', category: 'vege', minAgeMonths: null }), 6)).toBe(true)
    expect(suitsAge(lunch({ name: 'A', category: 'vege', minAgeMonths: 12 }), null)).toBe(true)
    expect(suitsAge(lunch({ name: 'A', category: 'vege', minAgeMonths: 8 }), 9)).toBe(true)
    expect(suitsAge(lunch({ name: 'A', category: 'vege', minAgeMonths: 12 }), 9)).toBe(false)
    expect(suitsAge(lunch({ name: 'A', category: 'vege', minAgeMonths: 12, ageAllowed: true }), 9)).toBe(true)
  })

  it('Remplacer : les pots trop grands viennent à la fin, avec leur âge', () => {
    const big = lunch({ id: 901, name: 'Lasagnes bolognaise', category: 'boeuf', minAgeMonths: 15, stock: 9 })
    const ok = lunch({ id: 902, name: 'Lentilles corail et potiron', category: 'vege', minAgeMonths: 6 })
    const alts = rankAlternatives({
      slot: 'midi',
      dayIndex: 3,
      plan: { midi: Array(7).fill(null), soir: Array(7).fill(null) },
      candidates: [big, ok].map((p) => ({ product: p, available: p.stock })),
      currentId: null,
      ageMonths: 9,
    })
    expect(alts.map((a) => a.product.id)).toEqual([902, 901])
    expect(alts[1].tooYoung).toBe(true)
    expect(createI18n('fr')._(alts[1].notes[0])).toBe('dès 15 mois')
  })
})

describe('repas pas à la maison', () => {
  it('lunchTargets : rotation ramenée au nombre de midis', () => {
    expect(lunchTargets(7)).toEqual({ viande: 3, poisson: 2, vege: 2, autre: 0 })
    expect(lunchTargets(2)).toEqual({ viande: 1, poisson: 1, vege: 0, autre: 0 })
    expect(lunchTargets(0)).toEqual({ viande: 0, poisson: 0, vege: 0, autre: 0 })
  })

  it('pas de pot pour les midis chez la nounou, la semaine reste équilibrée', () => {
    const nounou = { midi: [false, false, false, false, false, true, true], soir: Array(7).fill(true) }
    for (let seed = 1; seed <= 10; seed++) {
      const { lunch, dinner } = generateWeekPlan(varied(), evening(), seededRng(seed), 60, nounou)
      expect(lunch.slice(0, 5)).toEqual([null, null, null, null, null])
      expect(lunch[5]).not.toBeNull()
      expect(lunch[6]).not.toBeNull()
      expect(dinner.every((d) => d.product)).toBe(true)
      expect(groupOf(lunch[5]!.category)).not.toBe(groupOf(lunch[6]!.category))
    }
  })

  it("planCost ne pénalise pas un repas pas à la maison", () => {
    const away = { midi: Array(7).fill(false), soir: Array(7).fill(false) }
    const empty = Array(7).fill(null)
    const noDinner = Array(7).fill({ product: null, fallback: false })
    expect(planCost(empty, noDinner, away)).toBe(0)
    expect(planCost(empty, noDinner)).toBeGreaterThanOrEqual(1400)
  })
})
