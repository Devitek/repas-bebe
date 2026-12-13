import { createServerFn } from '@tanstack/react-start'
import type { I18n } from '@lingui/core'
import { msg, t } from '@lingui/core/macro'
import { eq, gte, ne, and, or, sql, asc, count, isNotNull } from 'drizzle-orm'
import { db } from '../db'
import { products, menus, menuEntries, children, childProducts } from '../db/schema'
import type { ChildProduct, SkipReason } from '../db/schema'
import { serverI18n } from './i18n-server'
import { productsForChild, requireChild } from './children-store'
import { ensurePlannings, saveWeekHome, weekHome } from './plannings-store'
import { applyFrom, homeDays, isHome, setHome } from '../lib/planning'
import type { Slot } from '../lib/planning'
import { generateWeekPlan, mondayOf, addDays, rankAlternatives, groupOf, suitsAge } from './menu-logic'

// ---------- Semaines ----------

// Lundi de la semaine en cours (heure du serveur)
function currentWeek(): string {
  return mondayOf(new Date())
}

// Paramètre « semaine » de l'URL → lundi de cette semaine (AAAA-MM-JJ).
// Valeur absente ou invalide : semaine en cours.
export function normalizeWeek(input?: string | null): string {
  const m = input?.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (!m) return currentWeek()
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
  if (Number.isNaN(d.getTime())) return currentWeek()
  return mondayOf(d)
}

function isPastWeek(weekStart: string): boolean {
  return weekStart < currentWeek()
}

// Pots déjà prévus dans les autres menus non validés (en cours ou à venir) :
// ceux des autres semaines de cet enfant, et ceux des autres enfants (le stock
// est commun). Ils ne sont pas encore retirés du stock : on les déduit pour ne
// pas les proposer deux fois. Les brouillons des semaines passées ne réservent
// rien.
async function reservedElsewhere(childId: number, weekStart: string) {
  const rows = await db
    .select({
      weekStart: menus.weekStart,
      childId: menus.childId,
      childName: children.name,
      productId: menuEntries.productId,
      n: count(),
    })
    .from(menuEntries)
    .innerJoin(menus, eq(menuEntries.menuId, menus.id))
    .innerJoin(children, eq(menus.childId, children.id))
    .where(
      and(
        eq(menus.status, 'draft'),
        gte(menus.weekStart, currentWeek()),
        or(ne(menus.childId, childId), ne(menus.weekStart, weekStart)),
        isNotNull(menuEntries.productId),
      ),
    )
    .groupBy(menus.weekStart, menus.childId, children.name, menuEntries.productId)
  const byProduct = new Map<number, number>()
  const byMenu = new Map<string, { weekStart: string; childId: number; childName: string; count: number }>()
  for (const r of rows) {
    byProduct.set(r.productId!, (byProduct.get(r.productId!) ?? 0) + r.n)
    const key = `${r.childId}:${r.weekStart}`
    const m = byMenu.get(key) ?? { weekStart: r.weekStart, childId: r.childId, childName: r.childName, count: 0 }
    m.count += r.n
    byMenu.set(key, m)
  }
  return {
    byProduct,
    // Menus qui réservent des pots : semaine, enfant (sameChild : cet enfant)
    weeks: [...byMenu.values()]
      .sort((a, b) => a.weekStart.localeCompare(b.weekStart) || a.childName.localeCompare(b.childName))
      .map((m) => ({ ...m, sameChild: m.childId === childId })),
  }
}

const PAST_WEEK = msg`Cette semaine est passée : son menu ne peut plus être modifié.`

// Âge de l'enfant en mois, calculé sur le téléphone (la date de naissance n'en
// sort jamais) et envoyé seulement pour ce calcul. Absent : pas de filtre d'âge.
type AgeInput = { ageMonths?: number | null }
function ageOf(data: AgeInput): number | null {
  const a = data.ageMonths
  return typeof a === 'number' && Number.isInteger(a) && a >= 0 && a < 240 ? a : null
}

// ---------- Server functions ----------

export const generateMenu = createServerFn({ method: 'POST' })
  .validator((data: { weekStart?: string } & AgeInput) => data)
  .handler(async ({ data }) => {
    const i18n = serverI18n()
    const child = await requireChild()
    const weekStart = normalizeWeek(data.weekStart)
    if (isPastWeek(weekStart)) throw new Error(i18n._(PAST_WEEK))

    // Un menu validé a déjà décompté le stock : le régénérer créerait un
    // second menu et un double décompte. On remplace alors pot par pot.
    const validated = await db.query.menus.findFirst({
      where: and(eq(menus.childId, child.id), eq(menus.weekStart, weekStart), eq(menus.status, 'validated')),
    })
    if (validated) {
      throw new Error(t(i18n)`Le menu de cette semaine est déjà validé : remplace les pots un par un.`)
    }

    // Pots « retirés des menus » : jamais tirés au sort (restent dans Remplacer)
    // Les pots prévus dans un autre menu non validé sont déduits du stock
    const { byProduct: reserved } = await reservedElsewhere(child.id, weekStart)
    const inStock = (await productsForChild(child.id))
      .filter((p) => p.stock > 0 && p.inMenus && suitsAge(p, ageOf(data)))
      .map((p) => ({ ...p, stock: p.stock - (reserved.get(p.id) ?? 0) }))
      .filter((p) => p.stock > 0)
    const lunchProducts = inStock.filter((p) => p.slot === 'midi')
    const dinnerProducts = inStock.filter((p) => p.slot === 'soir')

    // Repas pris à la maison cette semaine (planning + ajustements) : les autres
    // n'ont pas de pot
    const home = homeDays((await weekHome(child.id, weekStart)).mask)
    const { lunch: lunchPlan, dinner: dinnerPlan } = generateWeekPlan(lunchProducts, dinnerProducts, undefined, undefined, home)

    // Remplace le menu brouillon existant pour cette semaine
    const existing = await db.query.menus.findFirst({
      where: and(eq(menus.childId, child.id), eq(menus.weekStart, weekStart), eq(menus.status, 'draft')),
    })
    if (existing) await db.delete(menus).where(eq(menus.id, existing.id))

    const [menu] = await db.insert(menus).values({ childId: child.id, weekStart }).returning()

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
    menu.status === 'draft' && !past ? (await reservedElsewhere(menu.childId, menu.weekStart)).weeks : []
  // Repas à la maison (les autres cases sont « Pas à la maison »)
  const home = await weekHome(menu.childId, menu.weekStart)
  return { menu, entries, missingLunchGroups: past ? [] : missingLunchGroups, isPast: past, reservedWeeks, home }
}

// Contexte de la semaine affichée (en-tête, navigation, état vide).
export const getWeekInfo = createServerFn()
  .validator((data: { weekStart?: string }) => data)
  .handler(async ({ data }) => {
    const child = await requireChild()
    const weekStart = normalizeWeek(data.weekStart)
    const [{ total }] = await db
      .select({ total: sql<number>`coalesce(sum(${products.stock}), 0)::int` })
      .from(products)
    const { weeks } = await reservedElsewhere(child.id, weekStart)
    // Pots en stock dont l'âge est connu : sans eux, le filtre d'âge ne change rien
    const [{ aged }] = await db
      .select({ aged: sql<number>`count(*)::int` })
      .from(products)
      .where(and(sql`${products.stock} > 0`, isNotNull(products.minAgeMonths)))
    const home = await weekHome(child.id, weekStart)
    const { list, defaultId } = await ensurePlannings(child.id)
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
  .validator((data: { weekStart?: string }) => data)
  .handler(async ({ data }) => {
    const child = await requireChild()
    const weekStart = normalizeWeek(data.weekStart)
    const menu = await db.query.menus.findFirst({
      where: and(eq(menus.childId, child.id), eq(menus.weekStart, weekStart)),
      orderBy: (m, { desc }) => [desc(m.createdAt)],
    })
    if (!menu) return null
    return getMenuPayload(menu.id)
  })

// Contexte d'un créneau : menu, plan de la semaine et disponibilités.
async function loadEntryContext(i18n: I18n, entryId: number) {
  const [entry] = await db.select().from(menuEntries).where(eq(menuEntries.id, entryId))
  if (!entry) throw new Error(t(i18n)`Créneau introuvable`)
  const [menu] = await db.select().from(menus).where(eq(menus.id, entry.menuId))
  const entries = await db
    .select()
    .from(menuEntries)
    .where(eq(menuEntries.menuId, entry.menuId))
    .orderBy(asc(menuEntries.day))
  // Produits vus par l'enfant du menu (sa note, « Proposer dans les menus »)
  const all = await productsForChild(menu.childId)
  const byId = new Map(all.map((p) => [p.id, p]))

  const days = [...new Set(entries.map((e) => e.day))].sort()
  const plan = { midi: [] as (ChildProduct | null)[], soir: [] as (ChildProduct | null)[] }
  for (const d of days) {
    for (const slot of ['midi', 'soir'] as const) {
      const e = entries.find((x) => x.day === d && x.slot === slot)
      plan[slot].push(e?.productId ? (byId.get(e.productId) ?? null) : null)
    }
  }

  // Disponible = stock, moins les autres usages du menu s'il n'est pas encore
  // validé (un menu validé a déjà décompté ses pots), moins les pots prévus
  // dans les menus non validés des autres semaines.
  const usesElsewhere = new Map<number, number>()
  for (const [id, n] of (await reservedElsewhere(menu.childId, menu.weekStart)).byProduct) usesElsewhere.set(id, n)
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
  .validator((data: { entryId: number } & AgeInput) => data)
  .handler(async ({ data }) => {
    const ctx = await loadEntryContext(serverI18n(), data.entryId)
    return rankAlternatives({
      slot: ctx.entry.slot,
      dayIndex: ctx.dayIndex,
      plan: ctx.plan,
      candidates: ctx.candidates,
      currentId: ctx.entry.productId,
      ageMonths: ageOf(data),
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

// Remplace le pot d'un créneau. Sur un menu déjà validé, le stock est
// corrigé (ancien pot remis en stock, nouveau pot décompté).
export const replaceEntry = createServerFn({ method: 'POST' })
  .validator((data: { entryId: number; productId: number } & AgeInput) => data)
  .handler(async ({ data }) => {
    const i18n = serverI18n()
    const ctx = await loadEntryContext(i18n, data.entryId)
    if (isPastWeek(ctx.menu.weekStart)) throw new Error(i18n._(PAST_WEEK))
    if (ctx.entry.skipReason) throw new Error(t(i18n)`Ce repas est marqué « Pas servi » : indique d'abord qu'il a finalement été servi.`)
    const allowed = rankAlternatives({
      slot: ctx.entry.slot,
      dayIndex: ctx.dayIndex,
      plan: ctx.plan,
      candidates: ctx.candidates,
      currentId: ctx.entry.productId,
      ageMonths: ageOf(data),
    }).some((a) => a.product.id === data.productId)
    if (!allowed) throw new Error(t(i18n)`Ce pot ne peut pas être servi à ce créneau (ou plus en stock)`)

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
    const i18n = serverI18n()
    const [target] = await db.select({ weekStart: menus.weekStart }).from(menus).where(eq(menus.id, data.menuId))
    if (target && isPastWeek(target.weekStart)) throw new Error(i18n._(PAST_WEEK))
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
      // Un repas déjà marqué « Pas servi » ne retire rien du stock
      if (entry.productId && !entry.skipReason) {
        await db
          .update(products)
          .set({ stock: sql`GREATEST(${products.stock} - 1, 0)` })
          .where(eq(products.id, entry.productId))
      }
    }

    return getMenuPayload(data.menuId)
  })

// ---------- Planning de la semaine ----------

// Index du jour `today` dans la semaine (0 = lundi) : semaine à venir → 0,
// semaine passée → 7 (plus rien à changer).
function dayIndexFrom(weekStart: string, today: string): number {
  if (today < weekStart) return 0
  for (let d = 0; d < 7; d++) if (addDays(weekStart, d) === today) return d
  return 7
}

/**
 * Accorde le menu de la semaine (s'il existe) aux repas à la maison : une case
 * qui sort perd son pot (remis en stock si le menu est validé), une case qui
 * revient reçoit le meilleur pot disponible (décompté si le menu est validé).
 */
async function reconcileMenu(
  childId: number,
  weekStart: string,
  before: number,
  after: number,
  ageMonths: number | null,
  // Pot à remettre de préférence (annulation d'un « Pas à la maison »)
  preferProductId?: number,
) {
  const menu = await db.query.menus.findFirst({
    where: and(eq(menus.childId, childId), eq(menus.weekStart, weekStart)),
    orderBy: (m, { desc }) => [desc(m.createdAt)],
  })
  if (!menu) return
  const entries = await db.select().from(menuEntries).where(eq(menuEntries.menuId, menu.id))
  const i18n = serverI18n()
  for (let d = 0; d < 7; d++) {
    for (const slot of ['midi', 'soir'] as const) {
      const was = isHome(before, d, slot)
      const now = isHome(after, d, slot)
      if (was === now) continue
      const entry = entries.find((e) => e.day === addDays(weekStart, d) && e.slot === slot)
      if (!entry) continue
      if (!now) {
        if (!entry.productId) continue
        await db.transaction(async (tx) => {
          // Un pot « Pas servi » est déjà revenu en stock
          if (menu.status === 'validated' && !entry.skipReason) {
            await tx.update(products).set({ stock: sql`${products.stock} + 1` }).where(eq(products.id, entry.productId!))
          }
          await tx
            .update(menuEntries)
            .set({ productId: null, skipReason: null, skipNote: null })
            .where(eq(menuEntries.id, entry.id))
        })
        continue
      }
      // Case réintégrée : même choix que « Remplacer » (meilleure suggestion
      // adaptée à l'enfant), remplaçable ensuite
      const ctx = await loadEntryContext(i18n, entry.id)
      const ranked = rankAlternatives({
        slot,
        dayIndex: ctx.dayIndex,
        plan: ctx.plan,
        candidates: ctx.candidates,
        currentId: null,
        ageMonths,
      })
      const best =
        ranked.find((a) => a.product.id === preferProductId) ?? ranked.find((a) => !a.tooYoung && a.product.inMenus)
      if (!best) continue
      await db.transaction(async (tx) => {
        if (menu.status === 'validated') {
          await tx
            .update(products)
            .set({ stock: sql`GREATEST(${products.stock} - 1, 0)` })
            .where(eq(products.id, best.product.id))
        }
        await tx.update(menuEntries).set({ productId: best.product.id }).where(eq(menuEntries.id, entry.id))
      })
    }
  }
}

/**
 * Choisit le planning d'une semaine. Seuls aujourd'hui et les jours à venir
 * changent (leurs ajustements sont effacés) ; les repas passés ne bougent pas.
 */
export const setWeekPlanning = createServerFn({ method: 'POST' })
  .validator((data: { weekStart: string; planningId: number; today: string } & AgeInput) => data)
  .handler(async ({ data }) => {
    const i18n = serverI18n()
    const child = await requireChild()
    const weekStart = normalizeWeek(data.weekStart)
    const from = dayIndexFrom(weekStart, data.today)
    if (from >= 7) throw new Error(i18n._(PAST_WEEK))
    const { list } = await ensurePlannings(child.id)
    const planning = list.find((p) => p.id === data.planningId)
    if (!planning) throw new Error(t(i18n)`Ce planning n'existe plus.`)
    const before = (await weekHome(child.id, weekStart)).mask
    const after = applyFrom(before, planning.homeMask, from)
    await saveWeekHome(child.id, weekStart, planning.id, after)
    await reconcileMenu(child.id, weekStart, before, after, ageOf(data))
    return { ok: true }
  })

/** Ajuste une case de la semaine : « Pas à la maison » ou « Réintégrer ce repas ». */
export const setMealHome = createServerFn({ method: 'POST' })
  .validator(
    (data: { weekStart: string; day: string; slot: Slot; home: boolean; today: string; productId?: number } & AgeInput) =>
      data,
  )
  .handler(async ({ data }) => {
    const i18n = serverI18n()
    const child = await requireChild()
    const weekStart = normalizeWeek(data.weekStart)
    const dayIndex = dayIndexFrom(weekStart, data.day)
    if (dayIndex >= 7 || addDays(weekStart, dayIndex) !== data.day) throw new Error(t(i18n)`Date invalide`)
    if (data.day < data.today) throw new Error(t(i18n)`Ce repas est passé : il ne peut plus être changé.`)
    const current = await weekHome(child.id, weekStart)
    const after = setHome(current.mask, dayIndex, data.slot, data.home)
    await saveWeekHome(child.id, weekStart, current.planningId, after)
    await reconcileMenu(child.id, weekStart, current.mask, after, ageOf(data), data.productId)
    return { ok: true }
  })

// ---------- Pot non servi ----------

const SKIP_REASONS: SkipReason[] = ['repas_saute', 'autre_chose']

/**
 * « Pas servi » (repas passé ou du jour) : motif et note facultative. Si le menu
 * était validé, le pot revient dans le stock. Rappeler avec un autre motif ou
 * une autre note modifie seulement le motif.
 */
export const markNotServed = createServerFn({ method: 'POST' })
  .validator((data: { entryId: number; reason: SkipReason; note?: string | null; today: string }) => data)
  .handler(async ({ data }) => {
    const i18n = serverI18n()
    if (!SKIP_REASONS.includes(data.reason)) throw new Error(t(i18n)`Motif inconnu`)
    const note = data.note?.trim().slice(0, 200) || null
    const [entry] = await db.select().from(menuEntries).where(eq(menuEntries.id, data.entryId))
    if (!entry) throw new Error(t(i18n)`Créneau introuvable`)
    if (entry.day > data.today) throw new Error(t(i18n)`Ce repas n'a pas encore eu lieu.`)
    if (!entry.productId) throw new Error(t(i18n)`Aucun pot n'était prévu à ce repas.`)
    const [menu] = await db.select().from(menus).where(eq(menus.id, entry.menuId))
    await db.transaction(async (tx) => {
      if (!entry.skipReason && menu.status === 'validated') {
        await tx.update(products).set({ stock: sql`${products.stock} + 1` }).where(eq(products.id, entry.productId!))
      }
      await tx.update(menuEntries).set({ skipReason: data.reason, skipNote: note }).where(eq(menuEntries.id, entry.id))
    })
    return getMenuPayload(menu.id)
  })

/** « Finalement servi » : annule « Pas servi » (le pot est de nouveau retiré du stock si le menu est validé). */
export const markServed = createServerFn({ method: 'POST' })
  .validator((data: { entryId: number }) => data)
  .handler(async ({ data }) => {
    const i18n = serverI18n()
    const [entry] = await db.select().from(menuEntries).where(eq(menuEntries.id, data.entryId))
    if (!entry) throw new Error(t(i18n)`Créneau introuvable`)
    const [menu] = await db.select().from(menus).where(eq(menus.id, entry.menuId))
    if (!entry.skipReason) return getMenuPayload(menu.id)
    await db.transaction(async (tx) => {
      if (menu.status === 'validated' && entry.productId) {
        await tx
          .update(products)
          .set({ stock: sql`GREATEST(${products.stock} - 1, 0)` })
          .where(eq(products.id, entry.productId))
      }
      await tx.update(menuEntries).set({ skipReason: null, skipNote: null }).where(eq(menuEntries.id, entry.id))
    })
    return getMenuPayload(menu.id)
  })
