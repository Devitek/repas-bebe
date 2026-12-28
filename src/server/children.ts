import { createServerFn } from '@tanstack/react-start'
import { t } from '@lingui/core/macro'
import { eq } from 'drizzle-orm'
import { db } from '../db'
import { AVATARS, children } from '../db/schema'
import type { Avatar } from '../db/schema'
import { serverI18n } from './i18n-server'
import { resolveChild } from './children-store'
import { removeChild } from './meals-store'
import { UserError } from './errors'
import { id, isoDate, servedInput, text } from './input'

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

// Types et taille ; checkProfile donne ensuite un message précis
const profileInput = (data: { name: string; avatar: string }) => ({ name: text(data?.name, 1000), avatar: text(data?.avatar, 100) })

function checkProfile(data: { name: string; avatar: string }) {
  const i18n = serverI18n()
  const name = data.name.trim()
  if (!name) throw new UserError(t(i18n)`Indique un prénom (ou un surnom).`)
  if (name.length > 40) throw new UserError(t(i18n)`Ce prénom est trop long.`)
  if (!(AVATARS as readonly string[]).includes(data.avatar)) throw new UserError(t(i18n)`Avatar inconnu`)
  return { name, avatar: data.avatar as Avatar }
}

export const createChild = createServerFn({ method: 'POST' })
  .validator((data: { name: string; avatar: string }) => profileInput(data))
  .handler(async ({ data }) => {
    const [child] = await db.insert(children).values(checkProfile(data)).returning()
    return toInfo(child)
  })

export const updateChild = createServerFn({ method: 'POST' })
  .validator((data: { id: number; name: string; avatar: string }) => ({ id: id(data?.id), ...profileInput(data) }))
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
  .validator((data: { id: number; today: string; served: { midi: boolean; soir: boolean } }) => ({
    id: id(data?.id),
    today: isoDate(data.today),
    served: servedInput(data.served),
  }))
  .handler(async ({ data }) => {
    return { returned: await removeChild(data.id, data.today, data.served) }
  })
