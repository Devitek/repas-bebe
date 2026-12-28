import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { eq, getTableName, isTable, sql } from 'drizzle-orm'
import { describe, expect, it } from 'vitest'
import { db } from '.'
import * as schema from './schema'
import { addChild, addProduct } from '../test/db-fixtures'

// src/test/db-migrate.ts a appliqué les migrations sur une base vide.
describe('migrations', () => {
  const applied = async () => (await db.execute(sql`SELECT hash FROM drizzle.__drizzle_migrations`)).rows.length

  it('sont toutes appliquées sur une base vide', async () => {
    const journal = JSON.parse(readFileSync('drizzle/meta/_journal.json', 'utf8')) as { entries: unknown[] }
    expect(await applied()).toBe(journal.entries.length)
  })

  it('créent toutes les tables et colonnes du schéma', async () => {
    const tables = Object.values(schema).filter((x) => isTable(x))
    expect(tables.length).toBeGreaterThan(0)
    // Une lecture nomme chaque colonne : elle échoue s'il en manque une
    for (const table of tables) expect(await db.select().from(table), getTableName(table)).toEqual([])
  })

  it('ne changent rien quand on les relance', async () => {
    const before = await applied()
    execFileSync(process.execPath, ['migrate.mjs'], { stdio: 'pipe' })
    expect(await applied()).toBe(before)
  }, 30_000) // lance un processus : lent sur une machine chargée
})

describe('migration 0011 : un menu par enfant et par semaine', () => {
  const statements = readFileSync('drizzle/0011_adorable_zaran.sql', 'utf8').split('--> statement-breakpoint')

  it('nettoie les doublons avant de poser les contraintes', async () => {
    const lou = await addChild('Lou')
    const max = await addChild('Max')
    // Dans une transaction annulée : la base des autres tests ne change pas
    const undo = new Error('annulation')
    const run = db.transaction(async (tx) => {
      // Base telle qu'avant la migration
      await tx.execute(sql`DROP INDEX menus_child_id_week_start_unique`)
      await tx.execute(sql`DROP INDEX menu_entries_menu_id_day_slot_unique`)
      await tx.execute(sql`ALTER TABLE products DROP CONSTRAINT products_stock_check`)
      await tx.execute(sql`ALTER TABLE barcodes DROP CONSTRAINT barcodes_units_per_pack_check`)

      const [pot] = await tx
        .insert(schema.products)
        .values({ name: 'Purée Acme', category: 'boeuf', slot: 'midi', stock: -2 })
        .returning()
      await tx.insert(schema.barcodes).values([
        { code: '3000000000014', productId: pot.id, unitsPerPack: 0 },
        { code: '3000000000021', productId: pot.id, unitsPerPack: 24 },
        { code: '3000000000038', productId: pot.id, unitsPerPack: 4 },
      ])
      const at = (day: number) => new Date(2026, 11, day)
      const [validated, , , newest, other, alone] = await tx
        .insert(schema.menus)
        .values([
          // Semaine 1 : le menu validé reste, même plus ancien
          { childId: lou.id, weekStart: '2026-12-21', status: 'validated', createdAt: at(1) },
          { childId: lou.id, weekStart: '2026-12-21', status: 'draft', createdAt: at(2) },
          // Semaine 2 : le brouillon le plus récent reste
          { childId: lou.id, weekStart: '2026-12-28', createdAt: at(3) },
          { childId: lou.id, weekStart: '2026-12-28', createdAt: at(4) },
          // Même semaine, autre enfant ; autre semaine : ce ne sont pas des doublons
          { childId: max.id, weekStart: '2026-12-28', createdAt: at(5) },
          { childId: lou.id, weekStart: '2027-01-04', createdAt: at(6) },
        ])
        .returning()
      const entry = { menuId: validated.id, day: '2026-12-21', slot: 'midi' as const }
      const [first, , evening] = await tx
        .insert(schema.menuEntries)
        .values([{ ...entry, productId: pot.id }, entry, { ...entry, slot: 'soir' }])
        .returning()

      for (const statement of statements) await tx.execute(sql.raw(statement))

      const ids = (rows: { id: number }[]) => rows.map((r) => r.id).sort((a, b) => a - b)
      expect(ids(await tx.select().from(schema.menus))).toEqual(ids([validated, newest, other, alone]))
      expect(ids(await tx.select().from(schema.menuEntries))).toEqual(ids([first, evening]))
      expect(await tx.select().from(schema.products)).toMatchObject([{ stock: 0 }])
      const codes = await tx.select().from(schema.barcodes).orderBy(schema.barcodes.code)
      expect(codes.map((c) => c.unitsPerPack)).toEqual([1, 12, 4])
      throw undo
    })
    await expect(run).rejects.toBe(undo)
  })

  it('refuse ensuite un doublon, un stock négatif et un pack impossible', async () => {
    const lou = await addChild()
    const pot = await addProduct({}, ['3000000000014'])
    const menu = { childId: lou.id, weekStart: '2026-12-28' }
    const [{ id: menuId }] = await db.insert(schema.menus).values(menu).returning()
    const entry = { menuId, day: '2026-12-28', slot: 'midi' as const }
    await db.insert(schema.menuEntries).values(entry)
    const refused = (constraint: string) => expect.objectContaining({ cause: expect.objectContaining({ constraint }) })
    await expect(db.insert(schema.menus).values(menu)).rejects.toEqual(refused('menus_child_id_week_start_unique'))
    await expect(db.insert(schema.menuEntries).values(entry)).rejects.toEqual(refused('menu_entries_menu_id_day_slot_unique'))
    await expect(db.update(schema.products).set({ stock: -1 }).where(eq(schema.products.id, pot.id))).rejects.toEqual(
      refused('products_stock_check'),
    )
    await expect(db.update(schema.barcodes).set({ unitsPerPack: 13 })).rejects.toEqual(refused('barcodes_units_per_pack_check'))
  })
})
