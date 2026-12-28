import { afterAll, beforeEach } from 'vitest'
import { sql } from 'drizzle-orm'
import { db } from '../db'

// Chaque test part de tables vides, avec des identifiants qui repartent de 1.
beforeEach(async () => {
  const { rows } = await db.execute<{ tables: string }>(
    sql`SELECT string_agg(format('%I', tablename), ', ') AS tables FROM pg_tables WHERE schemaname = 'public'`,
  )
  await db.execute(sql.raw(`TRUNCATE ${rows[0].tables} RESTART IDENTITY CASCADE`))
})

afterAll(() => db.$client.end())
