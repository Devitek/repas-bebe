import { createServerFn } from '@tanstack/react-start'
import { t } from '@lingui/core/macro'
import { eq, sql } from 'drizzle-orm'
import { db } from '../db'
import { AVATARS, children, products } from '../db/schema'
import type { Avatar } from '../db/schema'
import { serverI18n } from './i18n-server'
import { childById, resolveChild } from './children-store'
import { upcomingMeals } from './meals-store'
import { UserError } from './errors'

// ---------- Profils enfants ----------

const toInfo = (c: { id: number; name: string; avatar: Avatar }) => ({ id: c.id, name: c.name, avatar: c.avatar })

/** Enfants, enfant courant, et s'il faut afficher la mire. */
export const getProfileState = createServerFn().handler(async () => {
  const { children: all, current } = await resolveChild()
  return {
    children: all.map(toInfo),
    currentId: current?.id ?? null,
    needsChoice: current === null,
  }
})

function checkProfile(data: { name: string; avatar: string }) {
  const i18n = serverI18n()
  const name = data.name.trim()
  if (!name) throw new UserError(t(i18n)`Indique un prénom (ou un surnom).`)
  if (name.length > 40) throw new UserError(t(i18n)`Ce prénom est trop long.`)
  if (!(AVATARS as readonly string[]).includes(data.avatar)) throw new UserError(t(i18n)`Avatar inconnu`)
  return { name, avatar: data.avatar as Avatar }
}

export const createChild = createServerFn({ method: 'POST' })
  .validator((data: { name: string; avatar: string }) => data)
  .handler(async ({ data }) => {
    const [child] = await db.insert(children).values(checkProfile(data)).returning()
    return toInfo(child)
  })

export const updateChild = createServerFn({ method: 'POST' })
  .validator((data: { id: number; name: string; avatar: string }) => data)
  .handler(async ({ data }) => {
    const [child] = await db.update(children).set(checkProfile(data)).where(eq(children.id, data.id)).returning()
    if (!child) throw new UserError(t(serverI18n())`Ce profil n'existe plus.`)
    return toInfo(child)
  })

/**
 * Supprime un profil : ses menus, notes (et plus tard plannings, autorisations)
 * partent en cascade. Les pots déjà décomptés pour ses repas à venir (menus
 * validés, pas encore servis) reviennent dans le stock.
 */
export const deleteChild = createServerFn({ method: 'POST' })
  .validator((data: { id: number; today: string; served: { midi: boolean; soir: boolean } }) => data)
  .handler(async ({ data }) => {
    const i18n = serverI18n()
    if (!/^\d{4}-\d{2}-\d{2}$/.test(data.today)) throw new UserError(t(i18n)`Date invalide`)
    const child = await childById(data.id)
    if (!child) return { returned: 0 }
    const upcoming = await upcomingMeals(data.today, data.served, data.id)
    const byProduct = new Map<number, number>()
    for (const m of upcoming) byProduct.set(m.productId, (byProduct.get(m.productId) ?? 0) + 1)
    await db.transaction(async (tx) => {
      for (const [productId, n] of byProduct) {
        await tx
          .update(products)
          .set({ stock: sql`${products.stock} + ${n}` })
          .where(eq(products.id, productId))
      }
      await tx.delete(children).where(eq(children.id, data.id))
    })
    return { returned: upcoming.length }
  })
