import { createServerFn } from '@tanstack/react-start'
import { eq, gt, and, sql, asc } from 'drizzle-orm'
import { db } from '../db'
import { products, menus, menuEntries } from '../db/schema'
import { generateWeekPlan, mondayOf, addDays } from './menu-logic'

// ---------- Server functions ----------

export const generateMenu = createServerFn({ method: 'POST' })
  .validator((data: { weekStart?: string }) => data)
  .handler(async ({ data }) => {
    const weekStart = data.weekStart ?? mondayOf(new Date())

    const inStock = await db.select().from(products).where(gt(products.stock, 0))
    const lunchProducts = inStock.filter((p) => p.slot === 'midi')
    const dinnerProducts = inStock.filter((p) => p.slot === 'soir')

    const { lunch: lunchPlan, dinner: dinnerPlan } = generateWeekPlan(lunchProducts, dinnerProducts)

    // Remplace le menu brouillon existant pour cette semaine
    const existing = await db.query.menus.findFirst({
      where: and(eq(menus.weekStart, weekStart), eq(menus.status, 'draft')),
    })
    if (existing) await db.delete(menus).where(eq(menus.id, existing.id))

    const [menu] = await db.insert(menus).values({ weekStart }).returning()

    const entries = []
    for (let day = 0; day < 7; day++) {
      entries.push(
        { menuId: menu.id, day: addDays(weekStart, day), slot: 'midi' as const, productId: lunchPlan[day]?.id ?? null },
        { menuId: menu.id, day: addDays(weekStart, day), slot: 'soir' as const, productId: dinnerPlan[day]?.product?.id ?? null },
      )
    }
    await db.insert(menuEntries).values(entries)

    return getMenuPayload(menu.id)
  })

async function getMenuPayload(menuId: number) {
  const [menu] = await db.select().from(menus).where(eq(menus.id, menuId))
  const entries = await db
    .select({
      id: menuEntries.id,
      day: menuEntries.day,
      slot: menuEntries.slot,
      productId: menuEntries.productId,
      productName: products.name,
      productCategory: products.category,
      productSlot: products.slot,
      productImage: products.imageUrl,
    })
    .from(menuEntries)
    .leftJoin(products, eq(menuEntries.productId, products.id))
    .where(eq(menuEntries.menuId, menuId))
    .orderBy(asc(menuEntries.day), asc(menuEntries.slot))
  return { menu, entries }
}

export const getMenuForWeek = createServerFn()
  .validator((data: { weekStart?: string }) => data)
  .handler(async ({ data }) => {
    const weekStart = data.weekStart ?? mondayOf(new Date())
    const menu = await db.query.menus.findFirst({
      where: eq(menus.weekStart, weekStart),
      orderBy: (m, { desc }) => [desc(m.createdAt)],
    })
    if (!menu) return null
    return getMenuPayload(menu.id)
  })

// Validation : décrémente le stock de tous les pots du menu
export const validateMenu = createServerFn({ method: 'POST' })
  .validator((data: { menuId: number }) => data)
  .handler(async ({ data }) => {
    const entries = await db
      .select()
      .from(menuEntries)
      .where(eq(menuEntries.menuId, data.menuId))

    for (const entry of entries) {
      if (entry.productId) {
        await db
          .update(products)
          .set({ stock: sql`GREATEST(${products.stock} - 1, 0)` })
          .where(eq(products.id, entry.productId))
      }
    }

    await db.update(menus).set({ status: 'validated' }).where(eq(menus.id, data.menuId))
    return getMenuPayload(data.menuId)
  })
