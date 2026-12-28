import { sql } from 'drizzle-orm'
import { describe, expect, it } from 'vitest'
import { db } from '../db'
import { children, menuEntries, menus, plannings, products } from '../db/schema'
import { createI18n } from '../lib/i18n'
import { ALL_HOME_MASK } from '../lib/planning'
import { addChild, addProduct, getProduct } from '../test/db-fixtures'
import { correctStocks } from './inventory-store'
import { removeChild } from './meals-store'
import { ensurePlannings, storePlanning } from './plannings-store'

const fr = createI18n('fr')
const served = { midi: false, soir: false }

/** Menu validé : deux repas du même pot, l'un passé, l'autre à venir. */
async function validatedMenu(childId: number, productId: number) {
  const [menu] = await db.insert(menus).values({ childId, weekStart: '2026-12-28', status: 'validated' }).returning()
  await db.insert(menuEntries).values([
    { menuId: menu.id, day: '2026-12-28', slot: 'midi', productId },
    { menuId: menu.id, day: '2026-12-30', slot: 'midi', productId },
  ])
}
const today = '2026-12-29'

describe('correctStocks', () => {
  it('retire les repas à venir des pots comptés, et vide les produits non scannés', async () => {
    const lou = await addChild()
    const [counted, kept, missing] = [await addProduct({ stock: 9 }), await addProduct({ stock: 4 }), await addProduct({ stock: 2 })]
    await validatedMenu(lou.id, counted.id)
    const res = await correctStocks({ counts: [{ productId: counted.id, count: 5 }], keepIds: [kept.id], today, served })
    expect(res).toEqual({ corrected: 2, shortages: [] })
    expect((await Promise.all([counted, kept, missing].map((p) => getProduct(p.id)))).map((p) => p.stock)).toEqual([4, 4, 0])
  })

  it('ne perd pas un pot scanné pendant le calcul', async () => {
    const pot = await addProduct({ stock: 1 })
    for (let i = 0; i < 10; i++) {
      await db.update(products).set({ stock: 1 })
      await Promise.all([
        correctStocks({ counts: [], keepIds: [pot.id], today, served }),
        db.update(products).set({ stock: sql`${products.stock} + 1` }),
      ])
      expect((await getProduct(pot.id)).stock).toBe(2)
    }
  })
})

describe('removeChild', () => {
  it('rend au stock les pots des repas à venir, une seule fois', async () => {
    const lou = await addChild()
    const pot = await addProduct({ stock: 1 })
    await validatedMenu(lou.id, pot.id)
    const returned = await Promise.all([removeChild(lou.id, today, served), removeChild(lou.id, today, served)])
    expect(returned.sort()).toEqual([0, 1])
    expect((await getProduct(pot.id)).stock).toBe(2)
    expect(await db.select().from(children)).toEqual([])
  })
})

describe('storePlanning', () => {
  it('crée, modifie et choisit le planning par défaut', async () => {
    const lou = await addChild()
    const id = await storePlanning(lou.id, { name: 'Vacances', homeMask: 5, isDefault: true }, fr)
    expect((await ensurePlannings(db, lou.id, fr)).defaultId).toBe(id)
    await storePlanning(lou.id, { id, name: 'Nounou', homeMask: ALL_HOME_MASK, isDefault: false }, fr)
    const { list, defaultId } = await ensurePlannings(db, lou.id, fr)
    expect([list[0].name, defaultId]).toEqual(['Nounou', id])
    const max = await addChild('Max')
    await expect(storePlanning(max.id, { id, name: 'X', homeMask: 1, isDefault: true }, fr)).rejects.toThrow("n'existe plus")
    expect(await db.select().from(plannings)).toHaveLength(2)
  })
})
