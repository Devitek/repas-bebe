// Plannings, côté serveur seulement (appelé depuis le corps des fonctions
// serveur ; aucun export importé par le navigateur).
import { t } from '@lingui/core/macro'
import { and, asc, eq } from 'drizzle-orm'
import { db } from '../db'
import { children, plannings, weekPlans } from '../db/schema'
import type { Planning } from '../db/schema'
import { ALL_HOME_MASK } from '../lib/planning'
import { serverI18n } from './i18n-server'

/**
 * Plannings d'un enfant. Un enfant sans planning reçoit « Tous les repas »,
 * qui devient son planning par défaut (nom dans la langue de la requête).
 */
export async function ensurePlannings(childId: number): Promise<{ list: Planning[]; defaultId: number }> {
  let list = await db.select().from(plannings).where(eq(plannings.childId, childId)).orderBy(asc(plannings.createdAt), asc(plannings.id))
  const [child] = await db.select({ defaultPlanningId: children.defaultPlanningId }).from(children).where(eq(children.id, childId))
  if (list.length === 0) {
    const [all] = await db
      .insert(plannings)
      .values({ childId, name: t(serverI18n())`Tous les repas`, homeMask: ALL_HOME_MASK })
      .returning()
    await db.update(children).set({ defaultPlanningId: all.id }).where(eq(children.id, childId))
    return { list: [all], defaultId: all.id }
  }
  let defaultId = child?.defaultPlanningId ?? null
  if (!defaultId || !list.some((p) => p.id === defaultId)) {
    defaultId = list[0].id
    await db.update(children).set({ defaultPlanningId: defaultId }).where(eq(children.id, childId))
  }
  list = list.sort((a, b) => Number(b.id === defaultId) - Number(a.id === defaultId))
  return { list, defaultId }
}

export type WeekHome = {
  /** Planning de la semaine (null : son planning a été supprimé depuis). */
  planningId: number | null
  planningName: string | null
  /** Repas du planning, sans les ajustements de la semaine. */
  planningMask: number
  /** Repas à la maison cette semaine (planning + ajustements). */
  mask: number
}

/** Repas à la maison d'un enfant pour une semaine. */
export async function weekHome(childId: number, weekStart: string): Promise<WeekHome> {
  const { list, defaultId } = await ensurePlannings(childId)
  const [row] = await db
    .select()
    .from(weekPlans)
    .where(and(eq(weekPlans.childId, childId), eq(weekPlans.weekStart, weekStart)))
  if (!row) {
    const def = list.find((p) => p.id === defaultId)!
    return { planningId: def.id, planningName: def.name, planningMask: def.homeMask, mask: def.homeMask }
  }
  const planning = list.find((p) => p.id === row.planningId) ?? null
  return {
    planningId: planning?.id ?? null,
    planningName: planning?.name ?? null,
    planningMask: planning?.homeMask ?? row.homeMask,
    mask: row.homeMask,
  }
}

export async function saveWeekHome(childId: number, weekStart: string, planningId: number | null, mask: number) {
  await db
    .insert(weekPlans)
    .values({ childId, weekStart, planningId, homeMask: mask })
    .onConflictDoUpdate({ target: [weekPlans.childId, weekPlans.weekStart], set: { planningId, homeMask: mask } })
}
