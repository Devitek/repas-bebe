import { drizzle } from 'drizzle-orm/node-postgres'
import pg from 'pg'
import * as schema from './schema'

const pool = new pg.Pool({
  connectionString:
    process.env.DATABASE_URL ?? 'postgres://repas:repas@localhost:5432/repas_bebe',
})

export const db = drizzle(pool, { schema })
