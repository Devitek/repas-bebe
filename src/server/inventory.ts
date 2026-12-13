import { createServerFn } from '@tanstack/react-start'
import type { I18n } from '@lingui/core'
import { t } from '@lingui/core/macro'
import { and, asc, eq, gt, inArray, isNotNull, or, sql } from 'drizzle-orm'
import { db } from '../db'
import { menuEntries, menus, products } from '../db/schema'
import { serverI18n } from './i18n-server'

// Inventaire : on compte les pots réellement présents dans le placard.
//
// Un menu validé a déjà retiré ses pots du stock alors qu'ils sont encore
// dans le placard tant que le repas n'a pas eu lieu. Pour ne pas les compter
// deux fois : nouveau stock = pots comptés − pots des repas validés à venir.
// Les repas passés non mangés (pot échangé contre un autre) sont ainsi
// rattrapés ; un pot prévu au menu qui n'est plus dans le placard est signalé.

export type InventoryInput = {
  /** Pots comptés, par produit. */
  counts: { productId: number; count: number }[]
  /** Produits non scannés à garder tels quels ; les autres non scannés passent à 0. */
  keepIds: number[]
  /** Date du jour côté téléphone (AAAA-MM-JJ). */
  today: string
  /** Repas d'aujourd'hui déjà servis (ne sont plus « à venir »). */
  served: { midi: boolean; soir: boolean }
}

// Appelée dans le corps des handlers : les messages sont traduits dans la
// langue de la requête.
function validate(i18n: I18n, data: InventoryInput): InventoryInput {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data.today)) throw new Error(t(i18n)`Date invalide`)
  for (const c of data.counts) {
    if (!Number.isInteger(c.count) || c.count < 0 || c.count > 9999) throw new Error(t(i18n)`Nombre de pots invalide`)
  }
  return data
}

type UpcomingMeal = { productId: number; day: string; slot: 'midi' | 'soir' }

// Repas des menus validés pas encore servis (de tous les enfants, ou d'un seul).
export async function upcomingMeals(
  today: string,
  served: InventoryInput['served'],
  childId?: number,
): Promise<UpcomingMeal[]> {
  const notServedToday = [
    ...(served.midi ? [] : ['midi' as const]),
    ...(served.soir ? [] : ['soir' as const]),
  ]
  const rows = await db
    .select({ productId: menuEntries.productId, day: menuEntries.day, slot: menuEntries.slot })
    .from(menuEntries)
    .innerJoin(menus, eq(menuEntries.menuId, menus.id))
    .where(
      and(
        eq(menus.status, 'validated'),
        isNotNull(menuEntries.productId),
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

async function compute(data: InventoryInput) {
  const counted = new Map(data.counts.map((c) => [c.productId, c.count]))
  const keep = new Set(data.keepIds)
  const upcoming = await upcomingMeals(data.today, data.served)
  const upcomingBy = new Map<number, UpcomingMeal[]>()
  for (const m of upcoming) upcomingBy.set(m.productId, [...(upcomingBy.get(m.productId) ?? []), m])

  const all = await db.select().from(products).orderBy(asc(products.slot), asc(products.name))
  const rows = all
    .map((p) => {
      const planned = upcomingBy.get(p.id)?.length ?? 0
      const isCounted = counted.has(p.id)
      // Pots dans le placard : comptés ; non scanné → 0, sauf s'il est gardé
      // tel quel (inconnu).
      const physical = isCounted ? counted.get(p.id)! : keep.has(p.id) ? null : 0
      const newStock = physical === null ? p.stock : Math.max(0, physical - planned)
      return {
        productId: p.id,
        name: p.name,
        brand: p.brand,
        imageUrl: p.imageUrl,
        slot: p.slot,
        stock: p.stock,
        planned,
        counted: isCounted ? counted.get(p.id)! : null,
        physical,
        newStock,
        delta: newStock - p.stock,
      }
    })
    // Inutile d'afficher les produits absents du placard et de l'app
    .filter((r) => r.counted !== null || r.stock > 0 || r.planned > 0)

  // Repas validés à venir dont le pot n'est plus dans le placard : les
  // premiers repas prennent les pots disponibles, les suivants manquent.
  const shortages = rows.flatMap((r) => {
    if (r.physical === null || r.physical >= r.planned) return []
    return (upcomingBy.get(r.productId) ?? []).slice(r.physical).map((m) => ({ ...m, name: r.name }))
  })
  shortages.sort((a, b) => a.day.localeCompare(b.day) || a.slot.localeCompare(b.slot))

  // Repas d'aujourd'hui présents dans un menu validé (pour « déjà servi ? »)
  const todayRows = await db
    .select({ slot: menuEntries.slot })
    .from(menuEntries)
    .innerJoin(menus, eq(menuEntries.menuId, menus.id))
    .where(and(eq(menus.status, 'validated'), eq(menuEntries.day, data.today), isNotNull(menuEntries.productId)))
  const todaySlots = [...new Set(todayRows.map((r) => r.slot))].sort()

  return { rows, shortages, todaySlots }
}

// Récapitulatif avant d'appliquer (aucune écriture).
export const previewInventory = createServerFn({ method: 'POST' })
  .validator((data: InventoryInput) => data)
  .handler(async ({ data }) => compute(validate(serverI18n(), data)))

// Applique les corrections de stock en une transaction.
export const applyInventory = createServerFn({ method: 'POST' })
  .validator((data: InventoryInput) => data)
  .handler(async ({ data }) => {
    const { rows, shortages } = await compute(validate(serverI18n(), data))
    const changes = rows.filter((r) => r.delta !== 0)
    await db.transaction(async (tx) => {
      for (const r of changes) {
        await tx.update(products).set({ stock: r.newStock }).where(eq(products.id, r.productId))
      }
    })
    return { corrected: changes.length, shortages }
  })
