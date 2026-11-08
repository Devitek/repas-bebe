import type { Product, Category } from '../db/schema'

export type Group = 'vege' | 'viande' | 'poisson' | 'autre'

export function groupOf(cat: Category): Group {
  if (cat === 'vege') return 'vege'
  if (cat === 'poisson') return 'poisson'
  if (cat === 'autre') return 'autre'
  return 'viande'
}

export function mondayOf(d: Date): string {
  const date = new Date(d)
  const day = (date.getDay() + 6) % 7 // 0 = lundi
  date.setDate(date.getDate() - day)
  return date.toISOString().slice(0, 10)
}

export function addDays(iso: string, n: number): string {
  const d = new Date(iso + 'T00:00:00Z')
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}

// Rotation cible du midi sur 7 jours : ~3 viandes, 2 poissons, 2 végé,
// sans deux jours consécutifs du même groupe, et en variant les viandes.
export function generateLunchPlan(
  available: Product[],
  sharedStock?: Map<number, number>,
): (Product | null)[] {
  const stock = sharedStock ?? new Map<number, number>(available.map((p) => [p.id, p.stock]))
  const quotas: Record<Group, number> = { viande: 3, poisson: 2, vege: 2, autre: 0 }
  const plan: (Product | null)[] = []
  let prevGroup: Group | null = null
  let prevCategory: Category | null = null

  const hasStock = (p: Product) => (stock.get(p.id) ?? 0) > 0

  for (let day = 0; day < 7; day++) {
    // Groupes candidats triés par quota restant décroissant
    const groups = (Object.keys(quotas) as Group[])
      .filter((g) => available.some((p) => groupOf(p.category) === g && hasStock(p)))
      .sort((a, b) => quotas[b] - quotas[a])

    let picked: Product | null = null
    for (const allowSameGroup of [false, true]) {
      for (const g of groups) {
        if (!allowSameGroup && g === prevGroup && g !== 'viande') continue
        let candidates = available.filter((p) => groupOf(p.category) === g && hasStock(p))
        if (g === 'viande') {
          // Varier le type de viande : éviter la même viande que la veille
          const varied = candidates.filter((p) => p.category !== prevCategory)
          if (varied.length > 0) candidates = varied
          else if (!allowSameGroup && prevGroup === 'viande') continue
        }
        if (candidates.length === 0) continue
        // Prendre le produit avec le plus de stock pour écouler en priorité
        candidates.sort((a, b) => (stock.get(b.id) ?? 0) - (stock.get(a.id) ?? 0))
        picked = candidates[0]
        break
      }
      if (picked) break
    }

    if (picked) {
      stock.set(picked.id, (stock.get(picked.id) ?? 0) - 1)
      const g = groupOf(picked.category)
      if (quotas[g] > 0) quotas[g]--
      prevGroup = g
      prevCategory = picked.category
    } else {
      prevGroup = null
      prevCategory = null
    }
    plan.push(picked)
  }
  return plan
}

// Soir : rotation simple en évitant le même pot deux soirs de suite
export type DinnerPick = { product: Product | null; fallback: boolean }

export function generateDinnerPlan(
  available: Product[],
  sharedStock?: Map<number, number>,
  fallbackVege: Product[] = [],
): DinnerPick[] {
  const stock =
    sharedStock ??
    new Map<number, number>([...available, ...fallbackVege].map((p) => [p.id, p.stock]))
  const plan: DinnerPick[] = []
  let prevId: number | null = null

  const pickFrom = (pool: Product[]): Product | null => {
    let candidates = pool.filter((p) => (stock.get(p.id) ?? 0) > 0)
    const varied = candidates.filter((p) => p.id !== prevId)
    if (varied.length > 0) candidates = varied
    candidates.sort((a, b) => (stock.get(b.id) ?? 0) - (stock.get(a.id) ?? 0))
    return candidates[0] ?? null
  }

  for (let day = 0; day < 7; day++) {
    let picked = pickFrom(available)
    let fallback = false
    if (!picked && fallbackVege.length > 0) {
      // Plus de pots "soir" : on se rabat sur un pot végé du midi (avec avertissement)
      picked = pickFrom(fallbackVege)
      fallback = picked !== null
    }
    if (picked) {
      stock.set(picked.id, (stock.get(picked.id) ?? 0) - 1)
      prevId = picked.id
    } else {
      prevId = null
    }
    plan.push({ product: picked, fallback })
  }
  return plan
}

// Plan complet de la semaine avec stock partagé entre midi et soir :
// le fallback végé du soir ne pioche pas dans les pots déjà prévus le midi.
export function generateWeekPlan(midi: Product[], soir: Product[]) {
  const stock = new Map<number, number>([...midi, ...soir].map((p) => [p.id, p.stock]))
  const lunch = generateLunchPlan(midi, stock)
  const dinner = generateDinnerPlan(
    soir,
    stock,
    midi.filter((p) => p.category === 'vege'),
  )
  return { lunch, dinner }
}
