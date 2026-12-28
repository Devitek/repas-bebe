import { eq } from 'drizzle-orm'
import { db } from '../db'
import { settings } from '../db/schema'
import { indexByCode, validate } from '../../shared-data/lib.mjs'
import type { SharedData, SharedEntry } from '../../shared-data/lib.mjs'

// Base partagée des corrections Open Food Facts (opt-in) — partie serveur
// uniquement (jamais importée par un composant).
// Désactivée par défaut : tant qu'elle l'est, l'instance ne contacte pas
// le site qui la publie.

const DEFAULT_URL = 'https://devitek.github.io/repas-bebe/data/corrections.json'
export const SHARED_URL = process.env.SHARED_CORRECTIONS_URL || DEFAULT_URL
const TTL_MS = 24 * 60 * 60 * 1000
const RETRY_MS = 15 * 60 * 1000
export const SHARED_KEY = 'shared_corrections'

export async function sharedEnabled(): Promise<boolean> {
  const [row] = await db.select().from(settings).where(eq(settings.key, SHARED_KEY))
  return row?.value === 'true'
}

let cache: { at: number; index: ReturnType<typeof indexByCode>; count: number } | null = null

// Heure du dernier échec : le site n'est pas redemandé à chaque scan
let failedAt: number | null = null

// Base téléchargée (24 h de cache) ; en cas d'échec on garde la dernière
// version valide, sinon on fait sans, et on réessaie au bout de 15 minutes.
// `force` : l'utilisateur vient de la demander, on réessaie tout de suite.
export async function loadIndex({ force = false } = {}) {
  if (cache && Date.now() - cache.at < TTL_MS) return cache
  if (!force && failedAt !== null && Date.now() - failedAt < RETRY_MS) return cache
  try {
    const res = await fetch(SHARED_URL, { signal: AbortSignal.timeout(5000), headers: { accept: 'application/json' } })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const data = (await res.json()) as SharedData
    if (validate(data).length) throw new Error('base partagée invalide')
    cache = { at: Date.now(), index: indexByCode(data), count: data.products.length }
    failedAt = null
  } catch {
    failedAt = Date.now()
  }
  return cache
}

export type SharedMatch = { entry: SharedEntry; units: number }

/** Correction partagée pour un code, si la base est activée. */
export async function lookupShared(code: string): Promise<SharedMatch | null> {
  if (!(await sharedEnabled())) return null
  return (await loadIndex())?.index.get(code) ?? null
}

export function resetSharedCache() {
  cache = null
  failedAt = null
}

/** Index déjà téléchargé (sans rien télécharger) et sa date. */
export function peekIndex() {
  return cache ? { index: cache.index, count: cache.count, at: new Date(cache.at).toISOString() } : null
}
