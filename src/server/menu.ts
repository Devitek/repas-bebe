import { createServerFn } from '@tanstack/react-start'
import { eq, and, sql, asc, isNotNull } from 'drizzle-orm'
import { db } from '../db'
import { products, menus, menuEntries, childProducts, skipReasonEnum } from '../db/schema'
import type { SkipReason } from '../db/schema'
import { serverI18n } from './i18n-server'
import { productsForChild, requireChild } from './children-store'
import { ensurePlannings, weekHome } from './plannings-store'
import type { Slot } from '../lib/planning'
import { rankAlternatives, groupOf } from './menu-logic'
import {
  chooseMealHome,
  chooseWeekPlanning,
  currentWeek,
  generateWeekMenu,
  isPastWeek,
  loadEntryContext,
  menuGone,
  normalizeWeek,
  replaceEntryProduct,
  reservedElsewhere,
  skipMeal,
  unskipMeal,
  validateWeekMenu,
} from './menu-store'
import { bool, id, isoDate, nullable, oneOf, optional, text } from './input'

// Les règles et les écritures sont dans menu-store.ts. Ici : l'enfant et la
// langue de la requête, et la réponse (lue une fois l'action enregistrée).

// Âge de l'enfant en mois, calculé sur le téléphone (la date de naissance n'en
// sort jamais) et envoyé seulement pour ce calcul. Absent : pas de filtre d'âge.
type AgeInput = { ageMonths?: number | null }
function ageOf(data: AgeInput): number | null {
  const a = data?.ageMonths
  return typeof a === 'number' && Number.isInteger(a) && a >= 0 && a < 240 ? a : null
}

const SLOTS = ['midi', 'soir'] as const

// Semaine lue dans l'adresse de la page : absente ou illisible, la semaine en cours
const weekInput = (data: { weekStart?: string }) => ({ weekStart: normalizeWeek(optional(data?.weekStart, (w) => text(w, 100))) })

// ---------- Server functions ----------

export const generateMenu = createServerFn({ method: 'POST' })
  .validator((data: { weekStart?: string } & AgeInput) => ({ ...weekInput(data), ageMonths: ageOf(data) }))
  .handler(async ({ data }) => {
    const child = await requireChild()
    const { menuId } = await generateWeekMenu(child.id, data.weekStart, data.ageMonths, serverI18n())
    return getMenuPayload(menuId)
  })

async function getMenuPayload(menuId: number) {
  const [menu] = await db.select().from(menus).where(eq(menus.id, menuId))
  if (!menu) throw menuGone(serverI18n())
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
      productRating: childProducts.rating,
      productInMenus: sql<boolean | null>`coalesce(${childProducts.inMenus}, true)`,
      productMinAge: products.minAgeMonths,
      skipReason: menuEntries.skipReason,
      skipNote: menuEntries.skipNote,
      productAgeAllowed: sql<boolean | null>`coalesce(${childProducts.ageAllowed}, false)`,
    })
    .from(menuEntries)
    .leftJoin(products, eq(menuEntries.productId, products.id))
    .leftJoin(
      childProducts,
      and(eq(childProducts.productId, menuEntries.productId), eq(childProducts.childId, menu.childId)),
    )
    .where(eq(menuEntries.menuId, menuId))
    .orderBy(asc(menuEntries.day), asc(menuEntries.slot))

  // Variété limitée : types de pots du midi absents du stock
  let missingLunchGroups: string[] = []
  if (menu.status === 'draft') {
    const midi = (await productsForChild(menu.childId)).filter((p) => p.slot === 'midi' && p.stock > 0 && p.inMenus)
    const present = new Set(midi.map((p) => groupOf(p.category)))
    missingLunchGroups = (['viande', 'poisson', 'vege'] as const).filter((g) => !present.has(g))
  }
  const past = isPastWeek(menu.weekStart)
  // Pots réservés par les menus non validés des autres semaines (bandeau)
  const reservedWeeks =
    menu.status === 'draft' && !past ? (await reservedElsewhere(db, menu.childId, menu.weekStart)).weeks : []
  // Repas à la maison (les autres cases sont « Pas à la maison »)
  const home = await weekHome(db, menu.childId, menu.weekStart, serverI18n())
  return { menu, entries, missingLunchGroups: past ? [] : missingLunchGroups, isPast: past, reservedWeeks, home }
}

// Contexte de la semaine affichée (en-tête, navigation, état vide).
export const getWeekInfo = createServerFn()
  .validator((data: { weekStart?: string }) => weekInput(data))
  .handler(async ({ data }) => {
    const i18n = serverI18n()
    const child = await requireChild()
    const { weekStart } = data
    const [{ total }] = await db
      .select({ total: sql<number>`coalesce(sum(${products.stock}), 0)::int` })
      .from(products)
    const { weeks } = await reservedElsewhere(db, child.id, weekStart)
    // Pots en stock dont l'âge est connu : sans eux, le filtre d'âge ne change rien
    const [{ aged }] = await db
      .select({ aged: sql<number>`count(*)::int` })
      .from(products)
      .where(and(sql`${products.stock} > 0`, isNotNull(products.minAgeMonths)))
    const home = await weekHome(db, child.id, weekStart, i18n)
    const { list, defaultId } = await ensurePlannings(db, child.id, i18n)
    return {
      // Planning de la semaine et plannings de l'enfant (feuille « Planning de la semaine »)
      home,
      plannings: list.map((p) => ({ id: p.id, name: p.name, homeMask: p.homeMask, isDefault: p.id === defaultId })),
      agedProducts: aged,
      weekStart,
      currentWeekStart: currentWeek(),
      isPast: isPastWeek(weekStart),
      stockTotal: total,
      reserved: weeks.reduce((n, w) => n + w.count, 0),
    }
  })

export const getMenuForWeek = createServerFn()
  .validator((data: { weekStart?: string }) => weekInput(data))
  .handler(async ({ data }) => {
    const child = await requireChild()
    const { weekStart } = data
    const menu = await db.query.menus.findFirst({
      where: and(eq(menus.childId, child.id), eq(menus.weekStart, weekStart)),
    })
    if (!menu) return null
    return getMenuPayload(menu.id)
  })

export const getAlternatives = createServerFn()
  .validator((data: { entryId: number } & AgeInput) => ({ entryId: id(data?.entryId), ageMonths: ageOf(data) }))
  .handler(async ({ data }) => {
    const ctx = await loadEntryContext(db, data.entryId, serverI18n())
    return rankAlternatives({
      slot: ctx.entry.slot,
      dayIndex: ctx.dayIndex,
      plan: ctx.plan,
      candidates: ctx.candidates,
      currentId: ctx.entry.productId,
      ageMonths: data.ageMonths,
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
      tooYoung: a.tooYoung,
      minAgeMonths: a.product.minAgeMonths,
      ageAllowed: a.product.ageAllowed,
      // Descripteurs Lingui, réduits à des champs sérialisables (valeurs : nombres
      // et chaînes) : traduits côté client avec i18n._()
      notes: a.notes.map((n) => ({
        id: n.id,
        message: n.message,
        values: n.values as Record<string, string | number> | undefined,
      })),
    }))
  })

export const replaceEntry = createServerFn({ method: 'POST' })
  .validator((data: { entryId: number; productId: number } & AgeInput) => ({
    entryId: id(data?.entryId),
    productId: id(data.productId),
    ageMonths: ageOf(data),
  }))
  .handler(async ({ data }) => {
    const { menuId } = await replaceEntryProduct(data.entryId, data.productId, data.ageMonths, serverI18n())
    return getMenuPayload(menuId)
  })

export const validateMenu = createServerFn({ method: 'POST' })
  .validator((data: { menuId: number }) => ({ menuId: id(data?.menuId) }))
  .handler(async ({ data }) => {
    await validateWeekMenu(data.menuId, serverI18n())
    return getMenuPayload(data.menuId)
  })

// ---------- Planning de la semaine ----------

export const setWeekPlanning = createServerFn({ method: 'POST' })
  .validator((data: { weekStart: string; planningId: number; today: string } & AgeInput) => ({
    weekStart: normalizeWeek(isoDate(data?.weekStart)),
    planningId: id(data.planningId),
    today: isoDate(data.today),
    ageMonths: ageOf(data),
  }))
  .handler(async ({ data }) => {
    const child = await requireChild()
    await chooseWeekPlanning(child.id, data, serverI18n())
    return { ok: true }
  })

export const setMealHome = createServerFn({ method: 'POST' })
  .validator(
    (data: { weekStart: string; day: string; slot: Slot; home: boolean; today: string; productId?: number } & AgeInput) => ({
      weekStart: normalizeWeek(isoDate(data?.weekStart)),
      day: isoDate(data.day),
      slot: oneOf(data.slot, SLOTS),
      home: bool(data.home),
      today: isoDate(data.today),
      productId: optional(data.productId, id),
      ageMonths: ageOf(data),
    }),
  )
  .handler(async ({ data }) => {
    const child = await requireChild()
    await chooseMealHome(child.id, data, serverI18n())
    return { ok: true }
  })

// ---------- Pot non servi ----------

export const markNotServed = createServerFn({ method: 'POST' })
  .validator((data: { entryId: number; reason: SkipReason; note?: string | null; today: string }) => ({
    entryId: id(data?.entryId),
    reason: oneOf(data.reason, skipReasonEnum.enumValues),
    note: optional(data.note, (n) => nullable(n, (v) => text(v, 1000))),
    today: isoDate(data.today),
  }))
  .handler(async ({ data }) => {
    const { menuId } = await skipMeal(data.entryId, data, serverI18n())
    return getMenuPayload(menuId)
  })

export const markServed = createServerFn({ method: 'POST' })
  .validator((data: { entryId: number }) => ({ entryId: id(data?.entryId) }))
  .handler(async ({ data }) => {
    const { menuId } = await unskipMeal(data.entryId, serverI18n())
    return getMenuPayload(menuId)
  })
