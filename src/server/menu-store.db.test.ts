import { and, eq, sql } from 'drizzle-orm'
import { describe, expect, it } from 'vitest'
import { db } from '../db'
import { menuEntries, menus, plannings, products, weekPlans } from '../db/schema'
import { createI18n } from '../lib/i18n'
import { ALL_HOME_MASK, setHome } from '../lib/planning'
import { addChild, addProduct, getProduct } from '../test/db-fixtures'
import { withChildLock } from './children-store'
import { addDays } from './menu-logic'
import {
  chooseMealHome,
  chooseWeekPlanning,
  currentWeek,
  generateWeekMenu,
  replaceEntryProduct,
  skipMeal,
  unskipMeal,
  validateWeekMenu,
} from './menu-store'
import { ensurePlannings } from './plannings-store'

const fr = createI18n('fr')
const week = addDays(currentWeek(), 7)
const STOCK = 20
// « Pas servi » ne vaut que pour un repas passé ou du jour
const skip = { reason: 'repas_saute' as const, today: '2099-01-01' }

/** Vide les menus et remet les stocks : un essai de plus sur les mêmes pots. */
async function restart() {
  await db.delete(menus)
  await db.delete(weekPlans)
  await db.update(products).set({ stock: STOCK })
}

/** Un enfant et des pots pour chaque type de repas. */
async function setup() {
  const child = await addChild()
  for (const category of ['boeuf', 'poulet', 'poisson', 'vege'] as const) await addProduct({ name: `Acme ${category}`, category })
  for (const n of [1, 2]) await addProduct({ name: `Globex soir ${n}`, category: 'vege', slot: 'soir' })
  await restart()
  return child
}

const entriesOf = (menuId: number) =>
  db.select().from(menuEntries).where(eq(menuEntries.menuId, menuId)).orderBy(menuEntries.day, menuEntries.slot)

/** Menu écrit directement (le tirage au sort est lent), pots à tour de rôle. */
async function newMenu(childId: number, validated = true, reversed = false) {
  const all = await db.select().from(products).orderBy(products.id)
  if (reversed) all.reverse()
  const [{ id: menuId }] = await db.insert(menus).values({ childId, weekStart: week }).returning()
  await db.insert(menuEntries).values(
    [0, 1, 2, 3, 4, 5, 6].flatMap((d) =>
      (['midi', 'soir'] as const).map((slot) => {
        const pots = all.filter((p) => p.slot === slot)
        return { menuId, day: addDays(week, d), slot, productId: pots[d % pots.length].id }
      }),
    ),
  )
  if (validated) await validateWeekMenu(menuId, fr)
  const [entry] = await entriesOf(menuId)
  return { menuId, entry }
}

/** Écart de stock par rapport à ce que les menus validés ont dû retirer : vide si tout est juste. */
async function stockErrors() {
  const { rows } = await db.execute(sql`
    SELECT p.id, p.stock, ${STOCK} - count(e.id)::int AS expected
    FROM products p
    LEFT JOIN (menu_entries e JOIN menus m ON m.id = e.menu_id AND m.status = 'validated')
      ON e.product_id = p.id AND e.skip_reason IS NULL
    GROUP BY p.id HAVING p.stock <> ${STOCK} - count(e.id)`)
  return rows
}

const twice = <T>(fn: () => Promise<T>) => Promise.all([fn(), fn()])

// Chaque cas est rejoué : sans verrou, il n'échoue pas à tous les coups.
describe('actions simultanées sur un menu', () => {
  const ROUNDS = 10
  const rounds = async (fn: (childId: number) => Promise<void>) => {
    const child = await setup()
    for (let i = 0; i < ROUNDS; i++) {
      await restart()
      await fn(child.id)
      expect(await stockErrors()).toEqual([])
    }
  }

  it('deux « Pas servi » ne rendent le pot qu’une fois', () =>
    rounds(async (childId) => {
      const { entry } = await newMenu(childId)
      await twice(() => skipMeal(entry.id, skip, fr))
    }))

  it('deux « Finalement servi » ne retirent le pot qu’une fois', () =>
    rounds(async (childId) => {
      const { entry } = await newMenu(childId)
      await skipMeal(entry.id, skip, fr)
      await twice(() => unskipMeal(entry.id, fr))
    }))

  it('deux « Remplacer » ne rendent l’ancien pot qu’une fois', () =>
    rounds(async (childId) => {
      const { entry } = await newMenu(childId)
      const [other] = await db
        .select()
        .from(products)
        .where(and(eq(products.slot, entry.slot), sql`${products.id} <> ${entry.productId}`))
      await twice(() => replaceEntryProduct(entry.id, other.id, null, fr))
    }))

  const meal = (day: number, home = false) => ({
    weekStart: week,
    day: addDays(week, day),
    slot: 'midi' as const,
    home,
    today: week,
    ageMonths: null,
  })

  it('deux « Pas à la maison » sur la même case ne rendent le pot qu’une fois', () =>
    rounds(async (childId) => {
      const { menuId } = await newMenu(childId)
      await twice(() => chooseMealHome(childId, meal(0), fr))
      expect((await entriesOf(menuId)).filter((e) => !e.productId)).toHaveLength(1)
    }))

  it('« Pas à la maison » sur deux cases garde les deux ajustements', () =>
    rounds(async (childId) => {
      await newMenu(childId)
      await Promise.all([chooseMealHome(childId, meal(0), fr), chooseMealHome(childId, meal(1), fr)])
      const homeMask = setHome(setHome(ALL_HOME_MASK, 0, 'midi', false), 1, 'midi', false)
      expect(await db.select().from(weekPlans)).toMatchObject([{ homeMask }])
    }))

  it('deux « Valider » ne retirent les pots qu’une fois', () =>
    rounds(async (childId) => {
      const { menuId } = await newMenu(childId, false)
      await twice(() => validateWeekMenu(menuId, fr))
    }))

  it('deux « Générer » ne laissent qu’un menu, sans erreur', () =>
    rounds(async (childId) => {
      await twice(() => generateWeekMenu(childId, week, null, fr))
      expect(await db.select().from(menus)).toHaveLength(1)
      expect(await db.select().from(menuEntries)).toHaveLength(14)
    }))

  it('« Générer » et « Valider » ne laissent qu’un menu, et un message clair', () =>
    rounds(async (childId) => {
      const { menuId } = await newMenu(childId, false)
      const results = await Promise.allSettled([validateWeekMenu(menuId, fr), generateWeekMenu(childId, week, null, fr)])
      expect(await db.select().from(menus)).toHaveLength(1)
      const errors = results.flatMap((r) => (r.status === 'rejected' ? [String(r.reason.message)] : []))
      expect(errors).toHaveLength(1)
      expect(errors[0]).toMatch(/déjà validé|remplacé entre-temps/)
    }))

  it('deux enfants servis en même temps ne se bloquent pas', async () => {
    const lou = await setup()
    const max = await addChild('Max')
    // Planning par défaut « Tous les repas » : celui que suivent les menus de newMenu
    for (const { id } of [lou, max]) await ensurePlannings(db, id, fr)
    for (let i = 0; i < ROUNDS; i++) {
      await restart()
      // Mêmes pots, en ordre inverse : le cas où chacun attendrait l'autre
      const drafts = [await newMenu(lou.id, false), await newMenu(max.id, false, true)]
      await Promise.all(drafts.map((m) => validateWeekMenu(m.menuId, fr)))
      expect(await stockErrors()).toEqual([])
      // Toute la semaine sort, puis revient : beaucoup de pots changent à la fois
      const plan = async (childId: number, homeMask: number) => {
        const [p] = await db.insert(plannings).values({ childId, name: 'Essai', homeMask }).returning()
        return () => chooseWeekPlanning(childId, { weekStart: week, planningId: p.id, today: week, ageMonths: null }, fr)
      }
      for (const mask of [0, ALL_HOME_MASK]) {
        await Promise.all([await plan(lou.id, mask), await plan(max.id, mask)].map((run) => run()))
        expect(await stockErrors()).toEqual([])
      }
    }
  })
})

describe('menu-store', () => {
  it('annule toute la validation si une écriture échoue', async () => {
    const child = await setup()
    const { menuId } = await newMenu(child.id, false)
    // Le dernier pot mis à jour (par identifiant) refuse le changement
    const used = (await entriesOf(menuId)).map((e) => e.productId!)
    await db.execute(sql.raw(`
      CREATE FUNCTION panne() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE 'panne simulée'; END $$;
      CREATE TRIGGER panne BEFORE UPDATE ON products FOR EACH ROW WHEN (OLD.id = ${Math.max(...used)}) EXECUTE FUNCTION panne()`))
    try {
      await expect(validateWeekMenu(menuId, fr)).rejects.toThrow()
    } finally {
      await db.execute(sql`DROP FUNCTION panne CASCADE`)
    }
    expect(await db.select().from(menus)).toMatchObject([{ status: 'draft' }])
    expect((await db.select().from(products)).map((p) => p.stock)).toEqual(Array(6).fill(STOCK))
  })

  it('un second « Pas servi » ne change que le motif', async () => {
    const child = await setup()
    const { entry } = await newMenu(child.id)
    await skipMeal(entry.id, skip, fr)
    await skipMeal(entry.id, { ...skip, reason: 'autre_chose', note: ' compote ' }, fr)
    const [after] = await db.select().from(menuEntries).where(eq(menuEntries.id, entry.id))
    expect(after).toEqual({ ...entry, skipReason: 'autre_chose', skipNote: 'compote' })
    expect(await stockErrors()).toEqual([])
  })

  it('remet le pot préféré quand on réintègre un repas', async () => {
    const child = await setup()
    const { entry } = await newMenu(child.id)
    const meal = { weekStart: week, day: entry.day, slot: entry.slot, today: week, ageMonths: null }
    await chooseMealHome(child.id, { ...meal, home: false }, fr)
    await chooseMealHome(child.id, { ...meal, home: true, productId: entry.productId! }, fr)
    const [after] = await db.select().from(menuEntries).where(eq(menuEntries.id, entry.id))
    expect(after).toEqual(entry)
    expect(await stockErrors()).toEqual([])
  })

  it('garde le pot déjà en place quand on réintègre un repas', async () => {
    const child = await setup()
    const { defaultId } = await ensurePlannings(db, child.id, fr)
    const { menuId, entry } = await newMenu(child.id)
    const before = await entriesOf(menuId)
    // Le planning par défaut exclut ensuite ce repas : le menu déjà fait garde son pot
    const homeMask = setHome(ALL_HOME_MASK, 0, entry.slot, false)
    await db.update(plannings).set({ homeMask }).where(eq(plannings.id, defaultId))

    const meal = { weekStart: week, day: entry.day, slot: entry.slot, today: week, ageMonths: null }
    await chooseMealHome(child.id, { ...meal, home: true }, fr)
    expect(await entriesOf(menuId)).toEqual(before)
    expect(await stockErrors()).toEqual([])

    // Même chose en changeant le planning de toute la semaine
    await db.delete(weekPlans)
    const [all] = await db.insert(plannings).values({ childId: child.id, name: 'Tout', homeMask: ALL_HOME_MASK }).returning()
    await chooseWeekPlanning(child.id, { weekStart: week, planningId: all.id, today: week, ageMonths: null }, fr)
    expect(await entriesOf(menuId)).toEqual(before)
    expect(await stockErrors()).toEqual([])
  })

  it('régénère un brouillon, mais pas un menu validé ni une semaine passée', async () => {
    const child = await setup()
    const { menuId } = await newMenu(child.id, false)
    const again = await generateWeekMenu(child.id, week, null, fr)
    expect(again.menuId).not.toBe(menuId)
    expect((await entriesOf(again.menuId)).filter((e) => e.productId)).toHaveLength(14)
    await validateWeekMenu(again.menuId, fr)
    await expect(generateWeekMenu(child.id, week, null, fr)).rejects.toThrow('déjà validé')
    await expect(generateWeekMenu(child.id, addDays(currentWeek(), -7), null, fr)).rejects.toThrow('Cette semaine est passée')
    await expect(validateWeekMenu(menuId, fr)).rejects.toThrow('Ce menu a été remplacé entre-temps')
    await expect(skipMeal(999_999, skip, fr)).rejects.toThrow('Créneau introuvable')
  })

  it("remplace le pot d'un brouillon sans toucher au stock", async () => {
    const child = await setup()
    const { menuId, entry } = await newMenu(child.id, false)
    const other = (await db.select().from(products)).find((p) => p.slot === entry.slot && p.id !== entry.productId)!
    await replaceEntryProduct(entry.id, other.id, null, fr)
    expect((await entriesOf(menuId))[0]).toMatchObject({ productId: other.id })
    expect(await getProduct(other.id)).toMatchObject({ stock: STOCK })
  })
})

describe('withChildLock', () => {
  it("laisse les autres appareils ajouter des données liées à l'enfant", async () => {
    const child = await addChild()
    await withChildLock(child.id, async () => {
      // Autre connexion : ne doit pas attendre la fin du verrou
      await db.insert(plannings).values({ childId: child.id, name: 'Vacances', homeMask: 0 })
    })
    expect((await ensurePlannings(db, child.id, fr)).list).toHaveLength(1)
  })
})
