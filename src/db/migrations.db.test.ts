import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { getTableName, isTable, sql } from 'drizzle-orm'
import { describe, expect, it } from 'vitest'
import { db } from '.'
import * as schema from './schema'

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
  })
})
