// « Partager mes corrections », côté serveur seulement (aucune fonction serveur
// ici : ce module n'entre jamais dans le bundle du navigateur).
//
// 1. Comparaison : les fiches Open Food Facts manquantes sont lues une à une
//    (OFF limite le débit) et gardées dans off_snapshots. Elle tourne en
//    arrière-plan sur le serveur : on peut quitter la page.
// 2. Corrections : pour chaque produit, ce qui diffère de ce que l'app déduit
//    d'OFF, comparé à la base partagée et à ce que le foyer a déjà envoyé.
import { createHash } from 'node:crypto'
import { asc, inArray } from 'drizzle-orm'
import { db } from '../db'
import { barcodes, offSnapshots, products, sharedSent } from '../db/schema'
import type { Product } from '../db/schema'
import { fetchOff, normalize, offValues } from '../../shared-data/off.mjs'
import type { OffProduct } from '../../shared-data/off.mjs'
import type { SharedEntry } from '../../shared-data/lib.mjs'
import { canonicalEan } from '../lib/ean'

// ---------- Fiches Open Food Facts ----------

/** Garde la fiche OFF d'un code (null : inconnu d'OFF). */
export async function saveOffSnapshot(code: string, product: OffProduct | null) {
  const kept = product
    ? {
        product_name: product.product_name,
        product_name_fr: product.product_name_fr,
        brands: product.brands,
        quantity: product.quantity,
        categories_tags: product.categories_tags,
      }
    : null
  await db
    .insert(offSnapshots)
    .values({ code, product: kept, fetchedAt: new Date() })
    .onConflictDoUpdate({ target: offSnapshots.code, set: { product: kept, fetchedAt: new Date() } })
}

async function missingCodes(): Promise<string[]> {
  const all = await db.select({ code: barcodes.code }).from(barcodes).orderBy(asc(barcodes.code))
  const known = new Set((await db.select({ code: offSnapshots.code }).from(offSnapshots)).map((r) => r.code))
  // Un code qui n'est pas celui d'un produit n'a pas de fiche
  return all.map((r) => r.code).filter((c) => canonicalEan(c) && !known.has(c))
}

// ---------- Comparaison en arrière-plan ----------

export type ComparisonState = {
  status: 'idle' | 'running' | 'done' | 'error'
  done: number
  total: number
  /** Codes qu'Open Food Facts n'a pas pu lire (réessayés à la prochaine comparaison). */
  failed: number
  startedAt: string | null
  finishedAt: string | null
}

let state: ComparisonState = { status: 'idle', done: 0, total: 0, failed: 0, startedAt: null, finishedAt: null }

export function comparisonState(): ComparisonState {
  return state
}

const pause = (ms: number) => new Promise((r) => setTimeout(r, ms))

/** Lance la lecture des fiches manquantes (sans effet si elle tourne déjà). */
export async function startComparison() {
  if (state.status === 'running') return state
  const codes = await missingCodes()
  state = { status: 'running', done: 0, total: codes.length, failed: 0, startedAt: new Date().toISOString(), finishedAt: null }
  void (async () => {
    for (const code of codes) {
      let ok = false
      for (let attempt = 0; attempt < 3 && !ok; attempt++) {
        await pause(1200 * 2 ** attempt)
        try {
          await saveOffSnapshot(code, await fetchOff(canonicalEan(code) ?? code))
          ok = true
        } catch {
          // OFF ne répond pas ou limite le débit : nouvel essai, plus tard
        }
      }
      state = { ...state, done: state.done + 1, failed: state.failed + (ok ? 0 : 1) }
    }
    state = { ...state, status: 'done', finishedAt: new Date().toISOString() }
  })().catch(() => {
    state = { ...state, status: 'error', finishedAt: new Date().toISOString() }
  })
  return state
}

export async function missingCount(): Promise<number> {
  return (await missingCodes()).length
}

// ---------- Corrections ----------

export type CorrectionField = 'name' | 'brand' | 'category' | 'slot' | 'unitSize' | 'minAgeMonths' | 'units' | 'linked'
export type FieldDiff = {
  field: CorrectionField
  /** Ce que disait OFF (ou ce que l'app en déduisait) ; null : absent. */
  off: string | number | null
  /** Valeur de la base partagée, si elle en a une. */
  shared: string | number | null
  mine: string | number
  /** Pour units : le code-barres concerné. */
  code?: string
}
export type Correction = {
  productId: number
  name: string
  brand: string | null
  imageUrl: string | null
  entry: SharedEntry
  fields: FieldDiff[]
  group: 'new' | 'different' | 'sent' | 'identical'
  /** Partagée par ce foyer (date ISO), éventuellement modifiée depuis. */
  sentAt: string | null
  changedSinceSent: boolean
  fingerprint: string
}

const same = (a: unknown, b: unknown) =>
  typeof a === 'string' && typeof b === 'string' ? normalize(a.trim()) === normalize(b.trim()) : a === b

/** Empreinte d'une correction (ce qui serait envoyé). */
export function fingerprintOf(entry: SharedEntry): string {
  return createHash('sha256').update(JSON.stringify(entry)).digest('hex').slice(0, 16)
}

/**
 * Corrections du foyer. `shared` : index de la base partagée (code → entrée).
 * Mis de côté et comptés dans `skipped` : les produits dont une fiche OFF manque
 * (OFF n'a pas répondu ; ils reviendront à la prochaine comparaison), et ceux
 * dont un code n'est pas un EAN, que la base partagée refuse (tout le lot avec).
 */
export async function computeCorrections(
  shared: Map<string, { entry: SharedEntry; units: number }>,
): Promise<{ items: Correction[]; skipped: number }> {
  let skipped = 0
  const [rows, codes, snaps, sent] = await Promise.all([
    db.select().from(products).orderBy(asc(products.name)),
    db.select().from(barcodes),
    db.select().from(offSnapshots),
    db.select().from(sharedSent),
  ])
  const snapBy = new Map(snaps.map((s) => [s.code, s.product as OffProduct | null]))
  const sentBy = new Map(sent.map((s) => [s.productId, s]))
  const out: Correction[] = []
  for (const p of rows) {
    const mine = codes
      .filter((c) => c.productId === p.id)
      .map((c) => ({ code: c.code, units: c.unitsPerPack }))
      .sort((a, b) => a.units - b.units || a.code.localeCompare(b.code))
    if (mine.length === 0) continue
    if (mine.some((m) => canonicalEan(m.code) && !snapBy.has(m.code))) {
      skipped++
      continue
    }
    // Forme acceptée par la base partagée (un UPC-A de 12 chiffres prend un 0)
    const eans = new Map(mine.map((m) => [canonicalEan(m.code), m]))
    if (eans.has(null)) {
      skipped++
      continue
    }
    const codesSent = [...eans].map(([code, m]) => ({ code: code!, units: m.units }))
    const snapByEan = new Map([...eans].map(([code, m]) => [code!, snapBy.get(m.code) ?? null]))
    const c = correctionOf(p, codesSent, snapByEan, shared)
    if (!c) continue
    const s = sentBy.get(p.id)
    const fingerprint = fingerprintOf(c.entry)
    const sentNow = !!s && s.fingerprint === fingerprint
    out.push({
      ...c,
      group: c.group === 'identical' ? 'identical' : sentNow ? 'sent' : c.group,
      sentAt: s ? s.sentAt.toISOString() : null,
      changedSinceSent: !!s && !sentNow,
      fingerprint,
    })
  }
  return { items: out, skipped }
}

function correctionOf(
  p: Product,
  codes: { code: string; units: number }[],
  snapBy: Map<string, OffProduct | null>,
  sharedIndex: Map<string, { entry: SharedEntry; units: number }>,
): Omit<Correction, 'sentAt' | 'changedSinceSent' | 'fingerprint'> | null {
  const first = codes.map((c) => snapBy.get(c.code)).find(Boolean) ?? null
  const v = offValues(first)
  const sharedEntry = codes.map((c) => sharedIndex.get(c.code)?.entry).find(Boolean)
  const entry: SharedEntry = { codes }
  const fields: FieldDiff[] = []
  const add = (field: Exclude<CorrectionField, 'units' | 'linked'>, mineValue: string | number, offValue: string | number | null) => {
    ;(entry as Record<string, unknown>)[field] = mineValue
    const sharedValue = (sharedEntry as Record<string, unknown> | undefined)?.[field]
    fields.push({ field, off: offValue, shared: (sharedValue as string | number | undefined) ?? null, mine: mineValue })
  }
  if (p.name.trim() && p.name.trim() !== (v.name ?? '')) add('name', p.name.trim(), v.name)
  if (p.brand?.trim() && !same(p.brand, v.brand ?? '')) add('brand', p.brand.trim(), v.brand)
  if (p.slot !== v.slot) add('slot', p.slot, v.slot)
  if (p.category !== v.category) add('category', p.category, v.category)
  if (p.unitSize && p.unitSize !== v.unitSize) add('unitSize', p.unitSize, v.unitSize)
  if (p.minAgeMonths != null && p.minAgeMonths !== v.minAgeMonths) add('minAgeMonths', p.minAgeMonths, v.minAgeMonths)
  // Un pot du soir est végétarien : la catégorie accompagne le créneau
  if (entry.slot === 'soir' && entry.category === undefined) (entry as Record<string, unknown>).category = 'vege'
  for (const c of codes) {
    const offUnits = offValues(snapBy.get(c.code) ?? null).units
    if (offUnits !== c.units) {
      fields.push({ field: 'units', code: c.code, off: offUnits, shared: sharedIndex.get(c.code)?.units ?? null, mine: c.units })
    }
  }
  if (codes.length > 1) fields.push({ field: 'linked', off: null, shared: sharedEntry && codes.every((c) => sharedIndex.has(c.code)) ? 1 : null, mine: 1 })
  // Rien à corriger, ou correction que le format ne peut pas exprimer seule
  // (un seul code, 1 pot, aucun champ)
  const hasField = Object.keys(entry).length > 1
  if (!hasField && codes.length < 2 && codes.every((c) => c.units === 1)) return null
  if (fields.length === 0) return null

  // Comparaison avec la base partagée
  let group: Correction['group'] = 'new'
  if (sharedEntry) {
    const differs = fields.some((f) => f.shared !== null && !same(f.shared, f.mine))
    const missing = fields.some((f) => f.shared === null)
    group = differs ? 'different' : missing ? 'new' : 'identical'
  }
  return { productId: p.id, name: p.name, brand: p.brand, imageUrl: p.imageUrl, entry, fields, group }
}

export async function markSent(items: { productId: number; fingerprint: string }[]) {
  for (const it of items) {
    await db
      .insert(sharedSent)
      .values({ productId: it.productId, fingerprint: it.fingerprint, sentAt: new Date() })
      .onConflictDoUpdate({ target: sharedSent.productId, set: { fingerprint: it.fingerprint, sentAt: new Date() } })
  }
}

export type SentMark = { productId: number; fingerprint: string; sentAt: string }

/** Oublie un envoi et rétablit les marques d'avant, en une fois. */
export async function restoreSent(productIds: number[], previous: SentMark[]) {
  await db.transaction(async (tx) => {
    if (productIds.length) await tx.delete(sharedSent).where(inArray(sharedSent.productId, productIds))
    for (const { productId, fingerprint, sentAt } of previous) {
      const mark = { fingerprint, sentAt: new Date(sentAt) }
      await tx
        .insert(sharedSent)
        .values({ productId, ...mark })
        .onConflictDoUpdate({ target: sharedSent.productId, set: mark })
    }
  })
}
