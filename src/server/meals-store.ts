// Repas des menus, côté serveur seulement (module sans fonction serveur : il
// peut être importé par plusieurs modules de fonctions serveur sans entrer dans
// le bundle du navigateur).
import { and, asc, eq, gt, inArray, isNotNull, isNull, or, sql } from 'drizzle-orm'
import type { Conn } from '../db'
import { children, menuEntries, menus } from '../db/schema'
import { withChildLock } from './children-store'
import { changeStock } from './products-store'

export type UpcomingMeal = { productId: number; day: string; slot: 'midi' | 'soir' }

// Repas des menus validés pas encore servis (de tous les enfants, ou d'un seul).
export async function upcomingMeals(
  conn: Conn,
  today: string,
  served: { midi: boolean; soir: boolean },
  childId?: number,
): Promise<UpcomingMeal[]> {
  const notServedToday = [
    ...(served.midi ? [] : ['midi' as const]),
    ...(served.soir ? [] : ['soir' as const]),
  ]
  const rows = await conn
    .select({ productId: menuEntries.productId, day: menuEntries.day, slot: menuEntries.slot })
    .from(menuEntries)
    .innerJoin(menus, eq(menuEntries.menuId, menus.id))
    .where(
      and(
        eq(menus.status, 'validated'),
        isNotNull(menuEntries.productId),
        // Un repas « Pas servi » n'est plus à venir (son pot est revenu en stock)
        isNull(menuEntries.skipReason),
        childId === undefined ? undefined : eq(menus.childId, childId),
        or(
          gt(menuEntries.day, today),
          notServedToday.length
            ? and(eq(menuEntries.day, today), inArray(menuEntries.slot, notServedToday))
            : sql`false`,
        ),
      ),
    )
    .orderBy(asc(menuEntries.day), asc(menuEntries.slot))
  return rows.map((r) => ({ productId: r.productId!, day: r.day, slot: r.slot }))
}

/**
 * Supprime un enfant et ses menus. Les pots déjà décomptés pour ses repas à venir
 * reviennent dans le stock ; renvoie leur nombre.
 */
export async function removeChild(childId: number, today: string, served: { midi: boolean; soir: boolean }) {
  return withChildLock(childId, async (tx) => {
    const upcoming = await upcomingMeals(tx, today, served, childId)
    await changeStock(tx, upcoming.map((m) => [m.productId, 1]))
    await tx.delete(children).where(eq(children.id, childId))
    return upcoming.length
  })
}
