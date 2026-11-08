// Applique les migrations versionnées (dossier ./drizzle) — idempotent.
// Usage : node migrate.mjs  (DATABASE_URL requis)
// Pensé pour tourner en init container avec la même image que l'app.
import { drizzle } from 'drizzle-orm/node-postgres'
import { migrate } from 'drizzle-orm/node-postgres/migrator'
import pg from 'pg'

const url = process.env.DATABASE_URL
if (!url) {
  console.error('DATABASE_URL manquant')
  process.exit(1)
}

const pool = new pg.Pool({ connectionString: url })
try {
  await migrate(drizzle(pool), { migrationsFolder: new URL('./drizzle', import.meta.url).pathname })
  console.log('Migrations appliquées ✔')
} catch (err) {
  console.error('Échec des migrations :', err)
  process.exitCode = 1
} finally {
  await pool.end()
}
