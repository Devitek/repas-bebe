import { createServerFn } from '@tanstack/react-start'
import { asc } from 'drizzle-orm'
import { canonicalEan } from '../lib/ean'
import { bool } from './input'
import { db } from '../db'
import { barcodes, products, settings } from '../db/schema'
import { serialize } from '../../shared-data/lib.mjs'
import type { SharedEntry } from '../../shared-data/lib.mjs'
import { SHARED_KEY, SHARED_URL, loadIndex, resetSharedCache, sharedEnabled } from './shared-store'

// Base partagée des corrections Open Food Facts : fonctions serveur appelées
// par l'interface (réglage, export). La logique vit dans shared-store.ts.

export const getSharedSettings = createServerFn().handler(async () => {
  const enabled = await sharedEnabled()
  const loaded = enabled ? await loadIndex() : null
  return { enabled, url: SHARED_URL, products: loaded?.count ?? null }
})

export const setSharedCorrections = createServerFn({ method: 'POST' })
  .validator((data: { enabled: boolean }) => ({ enabled: bool(data?.enabled) }))
  .handler(async ({ data }) => {
    await db
      .insert(settings)
      .values({ key: SHARED_KEY, value: String(data.enabled) })
      .onConflictDoUpdate({ target: settings.key, set: { value: String(data.enabled) } })
    if (!data.enabled) resetSharedCache()
    const loaded = data.enabled ? await loadIndex({ force: true }) : null
    return { enabled: data.enabled, products: loaded?.count ?? null }
  })

// Tous les produits de l'instance au format de la base partagée, pour
// proposer plusieurs corrections d'un coup (aucune donnée personnelle : ni
// stock, ni note, ni menu).
export const exportProducts = createServerFn().handler(async () => {
  const rows = await db.select().from(products).orderBy(asc(products.name))
  const codes = await db.select().from(barcodes).orderBy(asc(barcodes.unitsPerPack), asc(barcodes.code))
  const list: SharedEntry[] = rows
    .map((p) => ({
      // Un code qui n'est pas un EAN rendrait tout le fichier invalide
      codes: codes
        .filter((c) => c.productId === p.id)
        .flatMap((c) => {
          const code = canonicalEan(c.code)
          return code ? [{ code, units: c.unitsPerPack }] : []
        }),
      name: p.name,
      ...(p.brand ? { brand: p.brand } : {}),
      category: p.category,
      slot: p.slot,
      ...(p.unitSize ? { unitSize: p.unitSize } : {}),
    }))
    .filter((e) => e.codes.length > 0)
  return serialize({ version: 1, products: list })
})
