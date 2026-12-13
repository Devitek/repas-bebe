// Repas pris à la maison sur une semaine : masque de 14 bits (base et
// navigateur). Bit (jour × 2 + créneau) : lundi = jour 0, midi = 0, soir = 1.
export type Slot = 'midi' | 'soir'

export const ALL_HOME_MASK = (1 << 14) - 1

const bit = (day: number, slot: Slot) => 1 << (day * 2 + (slot === 'midi' ? 0 : 1))

export function isHome(mask: number, day: number, slot: Slot): boolean {
  return (mask & bit(day, slot)) !== 0
}

export function setHome(mask: number, day: number, slot: Slot, home: boolean): number {
  return home ? mask | bit(day, slot) : mask & ~bit(day, slot)
}

/** Nombre de repas à la maison (sur 14). */
export function homeCount(mask: number): number {
  let n = 0
  for (let i = 0; i < 14; i++) if (mask & (1 << i)) n++
  return n
}

/** Masque → jours, pour la génération du menu. */
export function homeDays(mask: number): { midi: boolean[]; soir: boolean[] } {
  const days = [0, 1, 2, 3, 4, 5, 6]
  return { midi: days.map((d) => isHome(mask, d, 'midi')), soir: days.map((d) => isHome(mask, d, 'soir')) }
}

/** Cases ajustées cette semaine : celles qui diffèrent du planning. */
export function adjustedCount(mask: number, planningMask: number): number {
  return homeCount((mask ^ planningMask) & ALL_HOME_MASK)
}

/**
 * Nouveau planning pour une semaine commencée : les jours passés (index < fromDay)
 * gardent leurs repas ; aujourd'hui et la suite prennent ceux du planning.
 */
export function applyFrom(current: number, planningMask: number, fromDay: number): number {
  let mask = current
  for (let d = Math.max(0, fromDay); d < 7; d++) {
    for (const slot of ['midi', 'soir'] as const) mask = setHome(mask, d, slot, isHome(planningMask, d, slot))
  }
  return mask
}

/** Exemple des maquettes : midis du lundi au vendredi pas à la maison. */
export function weekdayLunchesAway(mask: number = ALL_HOME_MASK): number {
  let m = mask
  for (let d = 0; d < 5; d++) m = setHome(m, d, 'midi', false)
  return m
}
