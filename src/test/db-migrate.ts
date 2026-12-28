import { execFileSync } from 'node:child_process'
import pg from 'pg'

// Une fois avant tous les tests : repart d'une base vide et lui applique toutes
// les migrations, avec le script utilisé en production.
export default async function setup() {
  const url = process.env.TEST_DATABASE_URL!
  const client = new pg.Client({ connectionString: url })
  await client.connect()
  await client.query('DROP SCHEMA IF EXISTS drizzle CASCADE; DROP SCHEMA public CASCADE; CREATE SCHEMA public')
  await client.end()
  execFileSync(process.execPath, ['migrate.mjs'], { env: { ...process.env, DATABASE_URL: url }, stdio: 'pipe' })
}
