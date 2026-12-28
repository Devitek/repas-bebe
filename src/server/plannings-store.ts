// Plannings, côté serveur seulement (appelé depuis le corps des fonctions
// serveur ; aucun export importé par le navigateur).
import type { I18n } from '@lingui/core'
import { t } from '@lingui/core/macro'
import { and, asc, eq } from 'drizzle-orm'
import type { Conn } from '../db'
import { children, plannings, weekPlans } from '../db/schema'
import type { Planning } from '../db/schema'
import { ALL_HOME_MASK } from '../lib/planning'
import { withChildLock } from './children-store'
import { UserError } from './errors'

/**
 * Plannings d'un enfant. Un enfant sans planning reçoit « Tous les repas »,
 * qui devient son planning par défaut (nom dans la langue donnée).
 */
export async function ensurePlannings(conn: Conn, childId: number, i18n: I18n): Promise<{ list: Planning[]; defaultId: number }> {
  let list = await conn.select().from(plannings).where(eq(plannings.childId, childId)).orderBy(asc(plannings.createdAt), asc(plannings.id))
  const [child] = await conn.select({ defaultPlanningId: children.defaultPlanningId }).from(children).where(eq(children.id, childId))
  if (list.length === 0) {
    const [all] = await conn
      .insert(plannings)
      .values({ childId, name: t(i18n)`Tous les repas`, homeMask: ALL_HOME_MASK })
      .returning()
    await conn.update(children).set({ defaultPlanningId: all.id }).where(eq(children.id, childId))
    return { list: [all], defaultId: all.id }
  }
  let defaultId = child?.defaultPlanningId ?? null
  if (!defaultId || !list.some((p) => p.id === defaultId)) {
    defaultId = list[0].id
    await conn.update(children).set({ defaultPlanningId: defaultId }).where(eq(children.id, childId))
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
export async function weekHome(conn: Conn, childId: number, weekStart: string, i18n: I18n): Promise<WeekHome> {
  const { list, defaultId } = await ensurePlannings(conn, childId, i18n)
  const [row] = await conn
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

export async function saveWeekHome(
  conn: Conn,
  childId: number,
  weekStart: string,
  planningId: number | null,
  mask: number,
) {
  await conn
    .insert(weekPlans)
    .values({ childId, weekStart, planningId, homeMask: mask })
    .onConflictDoUpdate({ target: [weekPlans.childId, weekPlans.weekStart], set: { planningId, homeMask: mask } })
}

/** Crée (sans id) ou modifie un planning, et le choisit par défaut si demandé. */
export function storePlanning(
  childId: number,
  data: { id?: number; name: string; homeMask: number; isDefault: boolean },
  i18n: I18n,
): Promise<number> {
  const { name, homeMask } = data
  return withChildLock(childId, async (tx) => {
    const { defaultId } = await ensurePlannings(tx, childId, i18n)
    let id = data.id
    if (id) {
      const [updated] = await tx
        .update(plannings)
        .set({ name, homeMask })
        .where(and(eq(plannings.id, id), eq(plannings.childId, childId)))
        .returning()
      if (!updated) throw new UserError(t(i18n)`Ce planning n'existe plus.`)
    } else {
      const [created] = await tx.insert(plannings).values({ childId, name, homeMask }).returning()
      id = created.id
    }
    // Le planning par défaut ne se retire qu'en en choisissant un autre
    if (data.isDefault && id !== defaultId) {
      await tx.update(children).set({ defaultPlanningId: id }).where(eq(children.id, childId))
    }
    return id
  })
}
