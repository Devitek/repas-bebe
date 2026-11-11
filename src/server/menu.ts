import { createServerFn } from '@tanstack/react-start'
import { eq, gt, and, sql, asc } from 'drizzle-orm'
import { db } from '../db'
import { products, menus, menuEntries } from '../db/schema'
import type { Product } from '../db/schema'
import { generateWeekPlan, mondayOf, addDays, rankAlternatives, groupOf } from './menu-logic'

// ---------- Server functions ----------

export const generateMenu = createServerFn({ method: 'POST' })
  .validator((data: { weekStart?: string }) => data)
  .handler(async ({ data }) => {
    const weekStart = data.weekStart ?? mondayOf(new Date())

    // Un menu validé a déjà décompté le stock : le régénérer créerait un
    // second menu et un double décompte. On remplace alors pot par pot.
    const validated = await db.query.menus.findFirst({
      where: and(eq(menus.weekStart, weekStart), eq(menus.status, 'validated')),
    })
    if (validated) {
      throw new Error('Le menu de cette semaine est déjà validé : remplace les pots un par un.')
    }

    // Pots « retirés des menus » : jamais tirés au sort (restent dans Remplacer)
    const inStock = await db
      .select()
      .from(products)
      .where(and(gt(products.stock, 0), eq(products.inMenus, true)))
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
      productBrand: products.brand,
      productStock: products.stock,
      productUnitSize: products.unitSize,
      productRating: products.rating,
      productInMenus: products.inMenus,
    })
    .from(menuEntries)
    .leftJoin(products, eq(menuEntries.productId, products.id))
    .where(eq(menuEntries.menuId, menuId))
    .orderBy(asc(menuEntries.day), asc(menuEntries.slot))

  // Variété limitée : types de pots du midi absents du stock
  let missingLunchGroups: string[] = []
  if (menu.status === 'draft') {
    const midi = await db
      .select({ category: products.category })
      .from(products)
      .where(and(eq(products.slot, 'midi'), gt(products.stock, 0), eq(products.inMenus, true)))
    const present = new Set(midi.map((p) => groupOf(p.category)))
    missingLunchGroups = (['viande', 'poisson', 'vege'] as const).filter((g) => !present.has(g))
  }
  return { menu, entries, missingLunchGroups }
}

// Contexte de la semaine (en-tête, état vide) : lundi de la semaine en cours
// et nombre total de pots en stock.
export const getWeekInfo = createServerFn().handler(async () => {
  const [{ total }] = await db
    .select({ total: sql<number>`coalesce(sum(${products.stock}), 0)::int` })
    .from(products)
  return { weekStart: mondayOf(new Date()), stockTotal: total }
})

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

// Contexte d'un créneau : menu, plan de la semaine et disponibilités.
async function loadEntryContext(entryId: number) {
  const [entry] = await db.select().from(menuEntries).where(eq(menuEntries.id, entryId))
  if (!entry) throw new Error('Créneau introuvable')
  const [menu] = await db.select().from(menus).where(eq(menus.id, entry.menuId))
  const entries = await db
    .select()
    .from(menuEntries)
    .where(eq(menuEntries.menuId, entry.menuId))
    .orderBy(asc(menuEntries.day))
  const all = await db.select().from(products)
  const byId = new Map(all.map((p) => [p.id, p]))

  const days = [...new Set(entries.map((e) => e.day))].sort()
  const plan = { midi: [] as (Product | null)[], soir: [] as (Product | null)[] }
  for (const d of days) {
    for (const slot of ['midi', 'soir'] as const) {
      const e = entries.find((x) => x.day === d && x.slot === slot)
      plan[slot].push(e?.productId ? (byId.get(e.productId) ?? null) : null)
    }
  }

  // Disponible = stock, moins les autres usages du menu s'il n'est pas encore
  // validé (un menu validé a déjà décompté ses pots).
  const usesElsewhere = new Map<number, number>()
  if (menu.status === 'draft') {
    for (const e of entries) {
      if (e.id !== entry.id && e.productId) {
        usesElsewhere.set(e.productId, (usesElsewhere.get(e.productId) ?? 0) + 1)
      }
    }
  }
  const candidates = all.map((p) => ({ product: p, available: p.stock - (usesElsewhere.get(p.id) ?? 0) }))

  return { entry, menu, plan, dayIndex: days.indexOf(entry.day), candidates }
}

export const getAlternatives = createServerFn()
  .validator((data: { entryId: number }) => data)
  .handler(async ({ data }) => {
    const ctx = await loadEntryContext(data.entryId)
    return rankAlternatives({
      slot: ctx.entry.slot,
      dayIndex: ctx.dayIndex,
      plan: ctx.plan,
      candidates: ctx.candidates,
      currentId: ctx.entry.productId,
    }).map((a) => ({
      productId: a.product.id,
      name: a.product.name,
      brand: a.product.brand,
      imageUrl: a.product.imageUrl,
      category: a.product.category,
      rating: a.product.rating,
      inMenus: a.product.inMenus,
      available: a.available,
      fallback: a.fallback,
      notes: a.notes,
    }))
  })

// Remplace le pot d'un créneau. Sur un menu déjà validé, le stock est
// corrigé (ancien pot remis en stock, nouveau pot décompté).
export const replaceEntry = createServerFn({ method: 'POST' })
  .validator((data: { entryId: number; productId: number }) => data)
  .handler(async ({ data }) => {
    const ctx = await loadEntryContext(data.entryId)
    const allowed = rankAlternatives({
      slot: ctx.entry.slot,
      dayIndex: ctx.dayIndex,
      plan: ctx.plan,
      candidates: ctx.candidates,
      currentId: ctx.entry.productId,
    }).some((a) => a.product.id === data.productId)
    if (!allowed) throw new Error('Ce pot ne peut pas être servi à ce créneau (ou plus en stock)')

    await db.transaction(async (tx) => {
      if (ctx.menu.status === 'validated') {
        if (ctx.entry.productId) {
          await tx
            .update(products)
            .set({ stock: sql`${products.stock} + 1` })
            .where(eq(products.id, ctx.entry.productId))
        }
        await tx
          .update(products)
          .set({ stock: sql`GREATEST(${products.stock} - 1, 0)` })
          .where(eq(products.id, data.productId))
      }
      await tx.update(menuEntries).set({ productId: data.productId }).where(eq(menuEntries.id, data.entryId))
    })
    return getMenuPayload(ctx.menu.id)
  })

// Validation : décrémente le stock de tous les pots du menu
export const validateMenu = createServerFn({ method: 'POST' })
  .validator((data: { menuId: number }) => data)
  .handler(async ({ data }) => {
    // Passage draft → validated atomique : un double tap ne décompte pas deux fois
    const flipped = await db
      .update(menus)
      .set({ status: 'validated' })
      .where(and(eq(menus.id, data.menuId), eq(menus.status, 'draft')))
      .returning()
    if (flipped.length === 0) return getMenuPayload(data.menuId)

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

    return getMenuPayload(data.menuId)
  })
