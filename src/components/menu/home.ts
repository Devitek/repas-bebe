import { addDaysIso } from '../../lib/dates'
import { isHome } from '../../lib/planning'
import type { Slot } from '../../lib/planning'
import type { getWeekInfo } from '../../server/menu'

type WeekInfo = Awaited<ReturnType<typeof getWeekInfo>>
export type WeekHome = WeekInfo['home']
export type WeekPlanning = WeekInfo['plannings'][number]

/** Index du jour dans la semaine (0 = lundi), -1 hors de la semaine. */
export function dayIndex(weekStart: string, day: string): number {
  for (let d = 0; d < 7; d++) if (addDaysIso(weekStart, d) === day) return d
  return -1
}

/**
 * Premier jour modifiable de la semaine (comme le serveur) : semaine à venir → 0,
 * semaine en cours → aujourd'hui, semaine passée → 7. `today` inconnu (avant le
 * montage) : rien n'est modifiable.
 */
export function firstEditableDay(weekStart: string, today: string | null): number {
  if (!today) return 7
  if (today < weekStart) return 0
  const d = dayIndex(weekStart, today)
  return d === -1 ? 7 : d
}

/** Situation d'une case : à la maison cette semaine, et d'après le planning. */
export function cellHome(home: WeekHome, weekStart: string, day: string, slot: Slot) {
  const d = dayIndex(weekStart, day)
  if (d === -1) return { home: true, planned: true }
  return { home: isHome(home.mask, d, slot), planned: isHome(home.planningMask, d, slot) }
}
