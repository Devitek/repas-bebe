import { drizzle } from 'drizzle-orm/node-postgres'
import pg from 'pg'
import * as schema from './schema'

const pool = new pg.Pool({
  connectionString:
    process.env.DATABASE_URL ?? 'postgres://repas:repas@localhost:5432/repas_bebe',
  // Base injoignable : échouer vite plutôt que laisser la page en attente
  connectionTimeoutMillis: 5000,
  // Une connexion inactive ne retarde pas l'arrêt du processus
  allowExitOnIdle: true,
})

// Sans écouteur, une connexion inactive coupée par PostgreSQL arrête Node.js
pool.on('error', (e) => console.error('[base] connexion perdue :', e.message))

export const db = drizzle(pool, { schema })

/** Transaction en cours. */
export type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0]
/** Ce qui sait lire et écrire : la base, ou une transaction en cours. */
export type Conn = typeof db | Tx

// Vérifie que la base répond. Le délai couvre une base figée, qui accepte la
// connexion sans jamais répondre. Ne pas le mettre sur tout le groupe : une
// transaction qui le dépasse rendrait sa connexion encore ouverte, et les
// écritures suivantes seraient perdues sans erreur.
export async function pingDb() {
  const query: pg.QueryConfig & { query_timeout: number } = { text: 'SELECT 1', query_timeout: 5000 }
  await pool.query(query)
}
