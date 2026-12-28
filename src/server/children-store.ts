// Profils enfants, côté serveur seulement (fonctions appelées depuis le corps
// des fonctions serveur, jamais depuis le client).
//
// Enfant courant : cookie de session `repas-enfant`, posé par le navigateur
// quand on choisit un enfant (src/lib/child.ts). Sans cookie valide, un seul
// enfant est choisi d'office ; à partir de deux, l'app affiche la mire.
import { getCookie } from '@tanstack/react-start/server'
import { t } from '@lingui/core/macro'
import { asc, eq, inArray, sql } from 'drizzle-orm'
import { db } from '../db'
import type { Conn, Tx } from '../db'
import { childProducts, children, products } from '../db/schema'
import type { Child, ChildProduct, Product } from '../db/schema'
import { CHILD_COOKIE } from '../lib/child'
import { serverI18n } from './i18n-server'
import { UserError } from './errors'

export async function listChildren(conn: Conn = db): Promise<Child[]> {
  return conn.select().from(children).orderBy(asc(children.createdAt), asc(children.id))
}

/**
 * Une instance neuve n'a pas d'enfant : le premier est créé (prénom à changer).
 * Un verrou évite d'en créer deux si deux appareils l'ouvrent en même temps.
 */
export async function ensureFirstChild(name: () => string): Promise<Child[]> {
  const all = await listChildren()
  if (all.length > 0) return all
  return db.transaction(async (tx) => {
    await tx.execute(sql`SELECT pg_advisory_xact_lock(1)`)
    const again = await listChildren(tx)
    if (again.length > 0) return again
    return tx.insert(children).values({ name: name(), avatar: 'renard' }).returning()
  })
}

/**
 * Une action à la fois sur les menus d'un enfant : à deux téléphones, ou sur un
 * double appui, la seconde attend la première et repart de son résultat. Dans
 * `fn`, tout lire et écrire avec `tx` (avec `db`, une écriture sur la ligne de
 * l'enfant attendrait sans fin).
 */
export function withChildLock<T>(childId: number, fn: (tx: Tx) => Promise<T>): Promise<T> {
  return db.transaction(async (tx) => {
    // « no key update » : laisse passer les ajouts liés à l'enfant (notes…)
    await tx.select({ id: children.id }).from(children).where(eq(children.id, childId)).for('no key update')
    return fn(tx)
  })
}

export type ChildState = { children: Child[]; current: Child | null }

/** Enfants et enfant courant (null : plusieurs enfants et aucun choisi). */
export async function resolveChild(): Promise<ChildState> {
  const all = await ensureFirstChild(() => t(serverI18n())`Bébé`)
  const wanted = Number(getCookie(CHILD_COOKIE))
  const chosen = all.find((c) => c.id === wanted)
  if (chosen) return { children: all, current: chosen }
  return { children: all, current: all.length === 1 ? all[0] : null }
}

/** Enfant courant, ou erreur traduite s'il faut d'abord en choisir un. */
export async function requireChild(): Promise<Child> {
  const { current } = await resolveChild()
  if (!current) throw new UserError(t(serverI18n())`Choisis d'abord pour quel enfant.`)
  return current
}

/** Ce que pense l'enfant de ces produits (note, « Proposer dans les menus »). */
export async function withChildPrefs(childId: number, rows: Product[], conn: Conn = db): Promise<ChildProduct[]> {
  if (rows.length === 0) return []
  const prefs = await conn
    .select()
    .from(childProducts)
    .where(
      inArray(
        childProducts.productId,
        rows.map((p) => p.id),
      ),
    )
  const mine = new Map(prefs.filter((p) => p.childId === childId).map((p) => [p.productId, p]))
  return rows.map((p) => ({
    ...p,
    rating: mine.get(p.id)?.rating ?? null,
    inMenus: mine.get(p.id)?.inMenus ?? true,
    ageAllowed: mine.get(p.id)?.ageAllowed ?? false,
  }))
}

/** Tous les produits, vus par un enfant. */
export async function productsForChild(childId: number, conn: Conn = db): Promise<ChildProduct[]> {
  return withChildPrefs(childId, await conn.select().from(products), conn)
}

/** Enregistre la note, « Proposer dans les menus » et / ou l'autorisation d'âge d'un enfant. */
export async function setChildPrefs(
  childId: number,
  productId: number,
  prefs: { rating?: ChildProduct['rating']; inMenus?: boolean; ageAllowed?: boolean },
  tx: Pick<typeof db, 'insert'> = db,
) {
  const set = {
    ...(prefs.rating !== undefined ? { rating: prefs.rating } : {}),
    ...(prefs.inMenus !== undefined ? { inMenus: prefs.inMenus } : {}),
    ...(prefs.ageAllowed !== undefined ? { ageAllowed: prefs.ageAllowed } : {}),
  }
  if (Object.keys(set).length === 0) return
  await tx
    .insert(childProducts)
    .values({ childId, productId, ...set })
    .onConflictDoUpdate({ target: [childProducts.childId, childProducts.productId], set })
}

export async function childById(id: number): Promise<Child | undefined> {
  const [c] = await db.select().from(children).where(eq(children.id, id))
  return c
}
