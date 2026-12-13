import type { MessageDescriptor } from '@lingui/core'
import { msg } from '@lingui/core/macro'
import type { ChildProduct, Category } from '../db/schema'
import { nameSimilarity } from '../lib/match'

export type Group = 'vege' | 'viande' | 'poisson' | 'autre'
export type Rng = () => number

export function groupOf(cat: Category): Group {
  if (cat === 'vege') return 'vege'
  if (cat === 'poisson') return 'poisson'
  if (cat === 'autre') return 'autre'
  return 'viande'
}

function isoLocal(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function mondayOf(d: Date): string {
  const date = new Date(d)
  const day = (date.getDay() + 6) % 7 // 0 = lundi
  date.setDate(date.getDate() - day)
  // Date locale (toISOString décalerait d'un jour autour de minuit)
  return isoLocal(date)
}

export function addDays(iso: string, n: number): string {
  const d = new Date(iso + 'T00:00:00Z')
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}

// Générateur pseudo-aléatoire reproductible (tests).
export function seededRng(seed: number): Rng {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// Seuil à partir duquel deux plats sont jugés « proches »
// (ex. « pâtes façon bolognaise » bœuf vs « pâtes bolognaises » végé : 0,67).
export const SIMILAR = 0.5

// Effet de la note sur le tirage : « Adoré » légèrement favorisé, « Pas
// aimé » passe derrière. Aucun pot n'est retiré automatiquement.
export function ratingBonus(p: ChildProduct | null | undefined): number {
  if (p?.rating === 'adore') return 0.8
  if (p?.rating === 'pas_aime') return -3
  return 0
}

export function similarity(a: ChildProduct | null | undefined, b: ChildProduct | null | undefined): number {
  if (!a || !b) return 0
  if (a.id === b.id) return 1
  return nameSimilarity(a.name, b.name)
}

function groupClash(p: ChildProduct, q: ChildProduct | null | undefined): boolean {
  if (!q) return false
  const g = groupOf(p.category)
  const h = groupOf(q.category)
  if (g !== h) return false
  // Deux viandes de suite : seulement si c'est la même viande
  return g !== 'viande' || p.category === q.category
}

// Repas pris à la maison, jour par jour (lundi = 0). Un repas « pas à la
// maison » (planning, assistante maternelle…) n'a pas de pot.
export type HomeDays = { midi: boolean[]; soir: boolean[] }
export const ALL_HOME: HomeDays = { midi: Array(7).fill(true), soir: Array(7).fill(true) }

// Rotation du midi ramenée au nombre de midis à la maison : 3 viandes,
// 2 poissons, 2 végé pour 7 midis, proportionnellement sinon.
export function lunchTargets(lunches: number): Record<Group, number> {
  const viande = Math.round((lunches * 3) / 7)
  const poisson = Math.round((lunches * 2) / 7)
  return { viande, poisson, vege: Math.max(0, lunches - viande - poisson), autre: 0 }
}

// Choisit le meilleur candidat en relâchant progressivement les contraintes.
function pickBest(
  pool: ChildProduct[],
  passes: ((p: ChildProduct) => boolean)[],
  score: (p: ChildProduct) => number,
): ChildProduct | null {
  for (const allowed of passes) {
    let best: ChildProduct | null = null
    let bestScore = -Infinity
    for (const p of pool) {
      if (!allowed(p)) continue
      const s = score(p)
      if (s > bestScore) {
        best = p
        bestScore = s
      }
    }
    if (best) return best
  }
  return null
}

// Midi : rotation cible ~3 viandes, 2 poissons, 2 végé. On évite :
//  - deux jours de suite du même groupe (ou la même viande),
//  - deux plats proches de suite (bolognaise bœuf puis bolognaise végé),
//  - de répéter le même pot dans la semaine.
// Une part d'aléatoire fait que « Régénérer » propose un autre menu.
export function generateLunchPlan(
  available: ChildProduct[],
  sharedStock?: Map<number, number>,
  rng: Rng = Math.random,
  home: boolean[] = ALL_HOME.midi,
): (ChildProduct | null)[] {
  const stock = sharedStock ?? new Map<number, number>(available.map((p) => [p.id, p.stock]))
  const quotas = lunchTargets(home.filter(Boolean).length)
  const used = new Map<number, number>()
  const maxStock = Math.max(1, ...available.map((p) => p.stock))
  const plan: (ChildProduct | null)[] = []

  for (let day = 0; day < 7; day++) {
    if (!home[day]) {
      plan.push(null)
      continue
    }
    const prev = plan[day - 1] ?? null
    const pool = available.filter((p) => (stock.get(p.id) ?? 0) > 0)
    const notSimilar = (p: ChildProduct) => similarity(p, prev) < SIMILAR
    const varied = (p: ChildProduct) => !groupClash(p, prev)

    const picked = pickBest(
      pool,
      [(p) => varied(p) && notSimilar(p), notSimilar, varied, () => true],
      (p) =>
        quotas[groupOf(p.category)] * 1.5 -
        (used.get(p.id) ?? 0) * 2.5 -
        similarity(p, prev) * 4 +
        ((stock.get(p.id) ?? 0) / maxStock) * 0.5 +
        ratingBonus(p) +
        rng() * 2,
    )

    if (picked) {
      stock.set(picked.id, (stock.get(picked.id) ?? 0) - 1)
      used.set(picked.id, (used.get(picked.id) ?? 0) + 1)
      const g = groupOf(picked.category)
      if (quotas[g] > 0) quotas[g]--
    }
    plan.push(picked)
  }
  return plan
}

export type DinnerPick = { product: ChildProduct | null; fallback: boolean }

// Soir : pots « spécial soir » en évitant le même pot / un plat proche la
// veille au soir ou le midi du même jour. S'il n'y en a plus, pot végé du
// midi (avec avertissement).
export function generateDinnerPlan(
  available: ChildProduct[],
  sharedStock?: Map<number, number>,
  fallbackVege: ChildProduct[] = [],
  rng: Rng = Math.random,
  lunch: (ChildProduct | null)[] = [],
  home: boolean[] = ALL_HOME.soir,
): DinnerPick[] {
  const stock =
    sharedStock ??
    new Map<number, number>([...available, ...fallbackVege].map((p) => [p.id, p.stock]))
  const used = new Map<number, number>()
  for (const p of lunch) if (p) used.set(p.id, (used.get(p.id) ?? 0) + 1)
  const maxStock = Math.max(1, ...[...available, ...fallbackVege].map((p) => p.stock))
  const plan: DinnerPick[] = []

  for (let day = 0; day < 7; day++) {
    if (!home[day]) {
      plan.push({ product: null, fallback: false })
      continue
    }
    const prev = plan[day - 1]?.product ?? null
    const lunchToday = lunch[day] ?? null
    const pick = (pool: ChildProduct[]) =>
      pickBest(
        pool.filter((p) => (stock.get(p.id) ?? 0) > 0),
        [
          (p) => p.id !== prev?.id && similarity(p, prev) < SIMILAR && similarity(p, lunchToday) < SIMILAR,
          (p) => p.id !== prev?.id,
          () => true,
        ],
        (p) =>
          -(used.get(p.id) ?? 0) * 2.5 -
          similarity(p, prev) * 3 -
          similarity(p, lunchToday) * 2 +
          ((stock.get(p.id) ?? 0) / maxStock) * 0.5 +
          ratingBonus(p) +
          rng() * 2,
      )

    let picked = pick(available)
    let fallback = false
    if (!picked && fallbackVege.length > 0) {
      picked = pick(fallbackVege)
      fallback = picked !== null
    }
    if (picked) {
      stock.set(picked.id, (stock.get(picked.id) ?? 0) - 1)
      used.set(picked.id, (used.get(picked.id) ?? 0) + 1)
    }
    plan.push({ product: picked, fallback })
  }
  return plan
}

// Un essai : plan glouton (jour par jour) avec stock partagé midi/soir —
// le fallback végé du soir ne pioche pas dans les pots déjà prévus le midi.
function greedyWeekPlan(midi: ChildProduct[], soir: ChildProduct[], baseRng: Rng, home: HomeDays) {
  // Intensité de l'aléatoire variable d'un essai à l'autre : certains essais
  // suivent les préférences (quotas, stock), d'autres explorent davantage.
  const temperature = 1 + baseRng() * 4
  const rng: Rng = () => baseRng() * temperature
  const stock = new Map<number, number>([...midi, ...soir].map((p) => [p.id, p.stock]))
  const lunch = generateLunchPlan(midi, stock, rng, home.midi)
  const dinner = generateDinnerPlan(
    soir,
    stock,
    midi.filter((p) => p.category === 'vege'),
    rng,
    lunch,
    home.soir,
  )
  return { lunch, dinner }
}

// Coût global d'une semaine (plus bas = mieux). Un repas pas à la maison
// n'est pas un repas manqué.
export function planCost(lunch: (ChildProduct | null)[], dinner: DinnerPick[], home: HomeDays = ALL_HOME): number {
  let cost = 0
  const targets = lunchTargets(home.midi.filter(Boolean).length)
  const counts = new Map<number, number>()
  const groups: Record<Group, number> = { viande: 0, poisson: 0, vege: 0, autre: 0 }
  lunch.forEach((p, d) => {
    if (!home.midi[d]) return
    if (!p) return void (cost += 100)
    counts.set(p.id, (counts.get(p.id) ?? 0) + 1)
    groups[groupOf(p.category)]++
    const prev = lunch[d - 1]
    if (prev) {
      if (similarity(p, prev) >= SIMILAR) cost += 10 // bolognaise puis bolognaise
      if (groupClash(p, prev)) cost += 6 // végé puis végé, bœuf puis bœuf
    }
  })
  cost +=
    Math.abs(groups.viande - targets.viande) +
    Math.abs(groups.poisson - targets.poisson) +
    Math.abs(groups.vege - targets.vege)
  dinner.forEach(({ product: p, fallback }, d) => {
    if (!home.soir[d]) return
    if (!p) return void (cost += 100)
    counts.set(p.id, (counts.get(p.id) ?? 0) + 1)
    if (fallback) cost += 5
    const prev = dinner[d - 1]?.product
    if (prev?.id === p.id) cost += 10
    else if (similarity(p, prev) >= SIMILAR) cost += 4
    if (similarity(p, lunch[d]) >= SIMILAR) cost += 3
  })
  for (const c of counts.values()) cost += (c - 1) * 2 // même pot plusieurs fois
  // Note du pot : chaque « Pas aimé » coûte, chaque « Adoré » rapporte un peu
  for (const p of [...lunch, ...dinner.map((x) => x.product)]) cost -= ratingBonus(p)
  return cost
}

// Plan de la semaine : on génère de nombreux essais (aléatoires) et on tire
// au sort parmi les meilleurs. Évite les impasses du glouton (ex. le poulet
// épuisé en début de semaine, il ne reste que des bolognaises à enchaîner)
// tout en gardant de la variété d'une régénération à l'autre.
export function generateWeekPlan(
  midi: ChildProduct[],
  soir: ChildProduct[],
  rng: Rng = Math.random,
  attempts = 300,
  home: HomeDays = ALL_HOME,
) {
  const tries = Array.from({ length: attempts }, () => {
    const plan = greedyWeekPlan(midi, soir, rng, home)
    return { plan, cost: planCost(plan.lunch, plan.dinner, home) }
  })
  const best = Math.min(...tries.map((t) => t.cost))
  const top = tries.filter((t) => t.cost <= best + 1)
  return top[Math.floor(rng() * top.length)].plan
}

// ---------- Âge ----------

/**
 * Le pot convient-il à un enfant de `ageMonths` mois ? Âge du pot inconnu,
 * âge de l'enfant inconnu (date de naissance absente de ce téléphone) ou pot
 * autorisé malgré l'âge : oui.
 */
export function suitsAge(p: ChildProduct, ageMonths: number | null | undefined): boolean {
  if (p.minAgeMonths == null || ageMonths == null) return true
  return p.minAgeMonths <= ageMonths || p.ageAllowed
}

// ---------- Remplacement d'un pot dans un menu existant ----------

export type Alternative = {
  product: ChildProduct
  available: number
  fallback: boolean
  // Trop grand pour l'enfant (et pas autorisé) : jamais tiré au sort, mais
  // choisissable à la main, en bas de la liste.
  tooYoung: boolean
  // Raisons affichées dans « Remplacer » : traduites côté client (i18n._).
  notes: MessageDescriptor[]
  score: number
}

// Classe les pots qui peuvent remplacer celui d'un créneau donné, en tenant
// compte des jours voisins et du reste du menu. Le premier est la suggestion.
// Les pots trop grands pour l'enfant viennent à la fin (tooYoung).
export function rankAlternatives(opts: {
  slot: 'midi' | 'soir'
  dayIndex: number
  plan: { midi: (ChildProduct | null)[]; soir: (ChildProduct | null)[] }
  candidates: { product: ChildProduct; available: number }[]
  currentId: number | null
  ageMonths?: number | null
}): Alternative[] {
  const { slot, dayIndex, plan, currentId } = opts
  const line = plan[slot]
  const prev = line[dayIndex - 1] ?? null
  const next = line[dayIndex + 1] ?? null
  const otherSlot = plan[slot === 'midi' ? 'soir' : 'midi'][dayIndex] ?? null
  const usedElsewhere = new Map<number, number>()
  ;[...plan.midi, ...plan.soir].forEach((p, i) => {
    const isSelf = i === (slot === 'midi' ? dayIndex : 7 + dayIndex)
    if (p && !isSelf) usedElsewhere.set(p.id, (usedElsewhere.get(p.id) ?? 0) + 1)
  })
  const maxAvail = Math.max(1, ...opts.candidates.map((c) => c.available))

  return opts.candidates
    .filter((c) => c.available > 0 && c.product.id !== currentId)
    .filter((c) => (slot === 'midi' ? c.product.slot === 'midi' : c.product.slot === 'soir' || c.product.category === 'vege'))
    .map(({ product: p, available }) => {
      const fallback = slot === 'soir' && p.slot === 'midi'
      const notes: MessageDescriptor[] = []
      let score = (available / maxAvail) * 0.3 + ratingBonus(p) * 0.8
      const sPrev = similarity(p, prev)
      const sNext = similarity(p, next)
      const sOther = similarity(p, otherSlot)
      if (sPrev >= SIMILAR) notes.push(msg`proche de la veille`)
      if (sNext >= SIMILAR) notes.push(msg`proche du lendemain`)
      if (sOther >= SIMILAR) notes.push(slot === 'midi' ? msg`proche du soir` : msg`proche du midi`)
      score -= (sPrev + sNext) * 3 + sOther * 1.5
      if (slot === 'midi') {
        if (groupClash(p, prev) || groupClash(p, next)) {
          notes.push(msg`même type que la veille ou le lendemain`)
          score -= 2
        }
      }
      const used = usedElsewhere.get(p.id) ?? 0
      if (used > 0) {
        notes.push(msg`déjà ${used}× cette semaine`)
        score -= used * 2
      }
      if (fallback) {
        notes.push(msg`pot du midi`)
        score -= 3
      }
      const tooYoung = !suitsAge(p, opts.ageMonths)
      if (tooYoung) {
        const minAge = p.minAgeMonths ?? 0
        notes.unshift(msg`dès ${minAge} mois`)
      }
      return { product: p, available, fallback, tooYoung, notes, score }
    })
    .sort((a, b) => Number(a.tooYoung) - Number(b.tooYoung) || b.score - a.score)
}
