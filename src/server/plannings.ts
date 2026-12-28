import { createServerFn } from '@tanstack/react-start'
import { t } from '@lingui/core/macro'
import { and, eq } from 'drizzle-orm'
import { db } from '../db'
import { plannings } from '../db/schema'
import { ALL_HOME_MASK } from '../lib/planning'
import { serverI18n } from './i18n-server'
import { requireChild } from './children-store'
import { ensurePlannings, storePlanning } from './plannings-store'
import { UserError } from './errors'
import { bool, id, int, optional, text } from './input'

// ---------- Plannings nommés de l'enfant courant ----------

const toInfo = (p: { id: number; name: string; homeMask: number }, defaultId: number) => ({
  id: p.id,
  name: p.name,
  homeMask: p.homeMask,
  isDefault: p.id === defaultId,
})

export const listPlannings = createServerFn().handler(async () => {
  const child = await requireChild()
  const { list, defaultId } = await ensurePlannings(db, child.id, serverI18n())
  return list.map((p) => toInfo(p, defaultId))
})

export const getPlanning = createServerFn()
  .validator((data: { id: number }) => ({ id: id(data?.id) }))
  .handler(async ({ data }) => {
    const child = await requireChild()
    const { list, defaultId } = await ensurePlannings(db, child.id, serverI18n())
    const p = list.find((x) => x.id === data.id)
    return p ? toInfo(p, defaultId) : null
  })

/** Crée (sans id) ou modifie un planning de l'enfant courant. */
export const savePlanning = createServerFn({ method: 'POST' })
  .validator((data: { id?: number; name: string; homeMask: number; isDefault: boolean }) => ({
    id: optional(data?.id, id),
    name: text(data?.name, 1000),
    homeMask: int(data.homeMask, 0, ALL_HOME_MASK),
    isDefault: bool(data.isDefault),
  }))
  .handler(async ({ data }) => {
    const i18n = serverI18n()
    const child = await requireChild()
    const { name } = data
    if (!name) throw new UserError(t(i18n)`Donne un nom au planning.`)
    if (name.length > 40) throw new UserError(t(i18n)`Ce nom est trop long.`)
    return { id: await storePlanning(child.id, data, i18n) }
  })

export const deletePlanning = createServerFn({ method: 'POST' })
  .validator((data: { id: number }) => ({ id: id(data?.id) }))
  .handler(async ({ data }) => {
    const i18n = serverI18n()
    const child = await requireChild()
    const { defaultId } = await ensurePlannings(db, child.id, i18n)
    if (data.id === defaultId) throw new UserError(t(i18n)`Le planning par défaut ne peut pas être supprimé.`)
    // Les semaines qui le suivaient gardent leurs repas (week_plans.planning_id → null)
    await db.delete(plannings).where(and(eq(plannings.id, data.id), eq(plannings.childId, child.id)))
    return { ok: true }
  })
