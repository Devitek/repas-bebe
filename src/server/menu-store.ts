// Menus, côté serveur seulement. L'enfant et la langue sont reçus en paramètres :
// ces fonctions ne dépendent pas de la requête en cours et sont testées sur une
// vraie base (menu-store.db.test.ts).
//
// Les actions qui changent un menu passent par withChildLock : une à la fois par
// enfant. Ce qui sert à décider est relu après le verrou, avec `tx`.
import type { I18n } from '@lingui/core'
import { msg, t } from '@lingui/core/macro'
import { and, asc, count, eq, gte, isNotNull, ne, or, sql } from 'drizzle-orm'
import { db } from '../db'
import type { Conn, Tx } from '../db'
import { children, menuEntries, menus, products } from '../db/schema'
import type { ChildProduct, Menu, MenuEntry, SkipReason } from '../db/schema'
import { applyFrom, homeDays, isHome, setHome } from '../lib/planning'
import type { Slot } from '../lib/planning'
import { productsForChild, withChildLock } from './children-store'
import { addDays, generateWeekPlan, mondayOf, rankAlternatives, suitsAge } from './menu-logic'
import { ensurePlannings, saveWeekHome, weekHome } from './plannings-store'
import { UserError } from './errors'

// ---------- Semaines ----------

// Lundi de la semaine en cours (heure du serveur)
export function currentWeek(): string {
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

export function isPastWeek(weekStart: string): boolean {
  return weekStart < currentWeek()
}

// Pots déjà prévus dans les autres menus non validés (en cours ou à venir) :
// ceux des autres semaines de cet enfant, et ceux des autres enfants (le stock
// est commun). Ils ne sont pas encore retirés du stock : on les déduit pour ne
// pas les proposer deux fois. Les brouillons des semaines passées ne réservent
// rien.
export async function reservedElsewhere(conn: Conn, childId: number, weekStart: string) {
  const rows = await conn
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

// Index du jour `today` dans la semaine (0 = lundi) : semaine à venir → 0,
// semaine passée → 7 (plus rien à changer).
function dayIndexFrom(weekStart: string, today: string): number {
  if (today < weekStart) return 0
  for (let d = 0; d < 7; d++) if (addDays(weekStart, d) === today) return d
  return 7
}

// ---------- Lecture d'une case ----------

// Contexte d'un créneau : menu, plan de la semaine et disponibilités.
export async function loadEntryContext(conn: Conn, entryId: number, i18n: I18n) {
  const [entry] = await conn.select().from(menuEntries).where(eq(menuEntries.id, entryId))
  if (!entry) throw new UserError(t(i18n)`Créneau introuvable`)
  const [menu] = await conn.select().from(menus).where(eq(menus.id, entry.menuId))
  const entries = await conn
    .select()
    .from(menuEntries)
    .where(eq(menuEntries.menuId, entry.menuId))
    .orderBy(asc(menuEntries.day))
  // Produits vus par l'enfant du menu (sa note, « Proposer dans les menus »)
  const all = await productsForChild(menu.childId, conn)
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
  for (const [id, n] of (await reservedElsewhere(conn, menu.childId, menu.weekStart)).byProduct) usesElsewhere.set(id, n)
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

// ---------- Actions ----------

/** Le menu a été régénéré par un autre appareil. */
export function menuGone(i18n: I18n): UserError {
  return new UserError(t(i18n)`Ce menu a été remplacé entre-temps : recharge la page.`)
}

/** Une action sur un menu, sous le verrou de son enfant (pas toujours l'enfant courant). */
async function withMenuLock<T>(menuId: number, i18n: I18n, fn: (tx: Tx, menu: Menu) => Promise<T>): Promise<T> {
  // Un menu ne change jamais d'enfant : on peut lire lequel avant le verrou
  const [owner] = await db.select({ childId: menus.childId }).from(menus).where(eq(menus.id, menuId))
  if (!owner) throw menuGone(i18n)
  return withChildLock(owner.childId, async (tx) => {
    const [menu] = await tx.select().from(menus).where(eq(menus.id, menuId))
    if (!menu) throw menuGone(i18n)
    return fn(tx, menu)
  })
}

/** Une action sur une case, relue après le verrou. */
async function withEntryLock<T>(
  entryId: number,
  i18n: I18n,
  fn: (tx: Tx, menu: Menu, entry: MenuEntry) => Promise<T>,
): Promise<T> {
  const find = (conn: Conn) => conn.select().from(menuEntries).where(eq(menuEntries.id, entryId))
  const [before] = await find(db)
  if (!before) throw new UserError(t(i18n)`Créneau introuvable`)
  return withMenuLock(before.menuId, i18n, async (tx, menu) => {
    const [entry] = await find(tx)
    if (!entry) throw new UserError(t(i18n)`Créneau introuvable`)
    return fn(tx, menu, entry)
  })
}

/**
 * Change le stock de plusieurs pots (jamais sous 0). Toujours dans l'ordre des
 * identifiants : deux enfants servis en même temps ne se bloquent pas.
 */
async function changeStock(tx: Tx, changes: [productId: number, delta: number][]) {
  const byProduct = new Map<number, number>()
  for (const [id, delta] of changes) byProduct.set(id, (byProduct.get(id) ?? 0) + delta)
  for (const [id, delta] of [...byProduct].sort(([a], [b]) => a - b)) {
    if (delta === 0) continue
    await tx
      .update(products)
      .set({ stock: sql`GREATEST(${products.stock} + ${delta}, 0)` })
      .where(eq(products.id, id))
  }
}

/** Tire au sort le menu d'une semaine, à la place du brouillon s'il y en a un. */
export async function generateWeekMenu(
  childId: number,
  weekStart: string,
  ageMonths: number | null,
  i18n: I18n,
): Promise<{ menuId: number }> {
  if (isPastWeek(weekStart)) throw new UserError(i18n._(PAST_WEEK))
  return withChildLock(childId, async (tx) => {
    const thisWeek = and(eq(menus.childId, childId), eq(menus.weekStart, weekStart))
    // Un menu validé a déjà décompté le stock : le régénérer créerait un double
    // décompte. On remplace alors pot par pot.
    const [existing] = await tx.select().from(menus).where(thisWeek)
    if (existing?.status === 'validated') {
      throw new UserError(t(i18n)`Le menu de cette semaine est déjà validé : remplace les pots un par un.`)
    }

    // Pots « retirés des menus » : jamais tirés au sort (restent dans Remplacer)
    // Les pots prévus dans un autre menu non validé sont déduits du stock
    const { byProduct: reserved } = await reservedElsewhere(tx, childId, weekStart)
    const inStock = (await productsForChild(childId, tx))
      .filter((p) => p.stock > 0 && p.inMenus && suitsAge(p, ageMonths))
      .map((p) => ({ ...p, stock: p.stock - (reserved.get(p.id) ?? 0) }))
      .filter((p) => p.stock > 0)
    const lunchProducts = inStock.filter((p) => p.slot === 'midi')
    const dinnerProducts = inStock.filter((p) => p.slot === 'soir')

    // Repas pris à la maison cette semaine (planning + ajustements) : les autres
    // n'ont pas de pot
    const home = homeDays((await weekHome(tx, childId, weekStart, i18n)).mask)
    const { lunch: lunchPlan, dinner: dinnerPlan } = generateWeekPlan(lunchProducts, dinnerProducts, undefined, undefined, home)

    // Remplace le menu brouillon existant pour cette semaine
    if (existing) await tx.delete(menus).where(eq(menus.id, existing.id))
    const [menu] = await tx.insert(menus).values({ childId, weekStart }).returning()

    const entries = []
    for (let day = 0; day < 7; day++) {
      entries.push(
        { menuId: menu.id, day: addDays(weekStart, day), slot: 'midi' as const, productId: lunchPlan[day]?.id ?? null },
        { menuId: menu.id, day: addDays(weekStart, day), slot: 'soir' as const, productId: dinnerPlan[day]?.product?.id ?? null },
      )
    }
    await tx.insert(menuEntries).values(entries)
    return { menuId: menu.id }
  })
}

/** Validation : retire du stock tous les pots du menu (rien si c'est déjà fait). */
export async function validateWeekMenu(menuId: number, i18n: I18n) {
  await withMenuLock(menuId, i18n, async (tx, menu) => {
    if (isPastWeek(menu.weekStart)) throw new UserError(i18n._(PAST_WEEK))
    if (menu.status === 'validated') return
    await tx.update(menus).set({ status: 'validated' }).where(eq(menus.id, menuId))
    const entries = await tx.select().from(menuEntries).where(eq(menuEntries.menuId, menuId))
    // Un repas déjà marqué « Pas servi » ne retire rien du stock
    await changeStock(
      tx,
      entries.flatMap((e) => (e.productId && !e.skipReason ? [[e.productId, -1] as [number, number]] : [])),
    )
  })
}

/**
 * Remplace le pot d'une case. Sur un menu déjà validé, le stock est corrigé
 * (ancien pot remis en stock, nouveau pot décompté).
 */
export async function replaceEntryProduct(entryId: number, productId: number, ageMonths: number | null, i18n: I18n) {
  return withEntryLock(entryId, i18n, async (tx, menu, entry) => {
    if (isPastWeek(menu.weekStart)) throw new UserError(i18n._(PAST_WEEK))
    if (entry.skipReason) {
      throw new UserError(t(i18n)`Ce repas est marqué « Pas servi » : indique d'abord qu'il a finalement été servi.`)
    }
    // Déjà en place (double appui)
    if (entry.productId === productId) return { menuId: menu.id }
    const ctx = await loadEntryContext(tx, entryId, i18n)
    const allowed = rankAlternatives({
      slot: entry.slot,
      dayIndex: ctx.dayIndex,
      plan: ctx.plan,
      candidates: ctx.candidates,
      currentId: entry.productId,
      ageMonths,
    }).some((a) => a.product.id === productId)
    if (!allowed) throw new UserError(t(i18n)`Ce pot ne peut pas être servi à ce créneau (ou plus en stock)`)

    if (menu.status === 'validated') {
      await changeStock(tx, [...(entry.productId ? [[entry.productId, 1] as [number, number]] : []), [productId, -1]])
    }
    await tx.update(menuEntries).set({ productId }).where(eq(menuEntries.id, entryId))
    return { menuId: menu.id }
  })
}

/**
 * Accorde le menu de la semaine (s'il existe) aux repas à la maison : une case
 * qui sort perd son pot (remis en stock si le menu est validé), une case qui
 * revient reçoit le meilleur pot disponible (décompté si le menu est validé).
 */
async function reconcileMenu(
  tx: Tx,
  childId: number,
  weekStart: string,
  before: number,
  after: number,
  ageMonths: number | null,
  i18n: I18n,
  // Pot à remettre de préférence (annulation d'un « Pas à la maison »)
  preferProductId?: number,
) {
  if (before === after) return
  const [menu] = await tx.select().from(menus).where(and(eq(menus.childId, childId), eq(menus.weekStart, weekStart)))
  if (!menu) return
  const validated = menu.status === 'validated'
  // Les pots à changer se choisissent case par case, dans un ordre imprévisible :
  // on réserve d'abord tous les stocks, dans l'ordre (voir changeStock)
  if (validated) await tx.select({ id: products.id }).from(products).orderBy(asc(products.id)).for('no key update')
  const entries = await tx.select().from(menuEntries).where(eq(menuEntries.menuId, menu.id))
  for (let d = 0; d < 7; d++) {
    for (const slot of ['midi', 'soir'] as const) {
      const now = isHome(after, d, slot)
      if (isHome(before, d, slot) === now) continue
      const entry = entries.find((e) => e.day === addDays(weekStart, d) && e.slot === slot)
      if (!entry) continue
      if (!now) {
        if (!entry.productId) continue
        // Un pot « Pas servi » est déjà revenu en stock
        if (validated && !entry.skipReason) await changeStock(tx, [[entry.productId, 1]])
        await tx
          .update(menuEntries)
          .set({ productId: null, skipReason: null, skipNote: null })
          .where(eq(menuEntries.id, entry.id))
        continue
      }
      // Case qui a gardé son pot (planning par défaut modifié après la création
      // du menu) : il est déjà compté, on le laisse
      if (entry.productId) continue
      // Case réintégrée : même choix que « Remplacer » (meilleure suggestion
      // adaptée à l'enfant), remplaçable ensuite
      const ctx = await loadEntryContext(tx, entry.id, i18n)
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
      if (validated) await changeStock(tx, [[best.product.id, -1]])
      await tx.update(menuEntries).set({ productId: best.product.id }).where(eq(menuEntries.id, entry.id))
    }
  }
}

/**
 * Choisit le planning d'une semaine. Seuls aujourd'hui et les jours à venir
 * changent (leurs ajustements sont effacés) ; les repas passés ne bougent pas.
 */
export async function chooseWeekPlanning(
  childId: number,
  data: { weekStart: string; planningId: number; today: string; ageMonths: number | null },
  i18n: I18n,
) {
  const { weekStart } = data
  const from = dayIndexFrom(weekStart, data.today)
  if (from >= 7) throw new UserError(i18n._(PAST_WEEK))
  await withChildLock(childId, async (tx) => {
    const { list } = await ensurePlannings(tx, childId, i18n)
    const planning = list.find((p) => p.id === data.planningId)
    if (!planning) throw new UserError(t(i18n)`Ce planning n'existe plus.`)
    const before = (await weekHome(tx, childId, weekStart, i18n)).mask
    const after = applyFrom(before, planning.homeMask, from)
    await saveWeekHome(tx, childId, weekStart, planning.id, after)
    await reconcileMenu(tx, childId, weekStart, before, after, data.ageMonths, i18n)
  })
}

/** Ajuste une case de la semaine : « Pas à la maison » ou « Réintégrer ce repas ». */
export async function chooseMealHome(
  childId: number,
  data: {
    weekStart: string
    day: string
    slot: Slot
    home: boolean
    today: string
    productId?: number
    ageMonths: number | null
  },
  i18n: I18n,
) {
  const { weekStart } = data
  const dayIndex = dayIndexFrom(weekStart, data.day)
  if (dayIndex >= 7 || addDays(weekStart, dayIndex) !== data.day) throw new UserError(t(i18n)`Date invalide`)
  if (data.day < data.today) throw new UserError(t(i18n)`Ce repas est passé : il ne peut plus être changé.`)
  await withChildLock(childId, async (tx) => {
    const current = await weekHome(tx, childId, weekStart, i18n)
    const after = setHome(current.mask, dayIndex, data.slot, data.home)
    await saveWeekHome(tx, childId, weekStart, current.planningId, after)
    await reconcileMenu(tx, childId, weekStart, current.mask, after, data.ageMonths, i18n, data.productId)
  })
}

const SKIP_REASONS: SkipReason[] = ['repas_saute', 'autre_chose']

/**
 * « Pas servi » (repas passé ou du jour) : motif et note facultative. Si le menu
 * était validé, le pot revient dans le stock. Rappeler avec un autre motif ou
 * une autre note modifie seulement le motif.
 */
export async function skipMeal(
  entryId: number,
  data: { reason: SkipReason; note?: string | null; today: string },
  i18n: I18n,
) {
  if (!SKIP_REASONS.includes(data.reason)) throw new UserError(t(i18n)`Motif inconnu`)
  const note = data.note?.trim().slice(0, 200) || null
  return withEntryLock(entryId, i18n, async (tx, menu, entry) => {
    if (entry.day > data.today) throw new UserError(t(i18n)`Ce repas n'a pas encore eu lieu.`)
    if (!entry.productId) throw new UserError(t(i18n)`Aucun pot n'était prévu à ce repas.`)
    if (!entry.skipReason && menu.status === 'validated') await changeStock(tx, [[entry.productId, 1]])
    await tx.update(menuEntries).set({ skipReason: data.reason, skipNote: note }).where(eq(menuEntries.id, entryId))
    return { menuId: menu.id }
  })
}

/** « Finalement servi » : annule « Pas servi » (le pot est de nouveau retiré du stock si le menu est validé). */
export async function unskipMeal(entryId: number, i18n: I18n) {
  return withEntryLock(entryId, i18n, async (tx, menu, entry) => {
    if (entry.skipReason) {
      if (menu.status === 'validated' && entry.productId) await changeStock(tx, [[entry.productId, -1]])
      await tx.update(menuEntries).set({ skipReason: null, skipNote: null }).where(eq(menuEntries.id, entryId))
    }
    return { menuId: menu.id }
  })
}
