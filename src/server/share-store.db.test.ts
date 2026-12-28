import { describe, expect, it } from 'vitest'
import { validate } from '../../shared-data/lib.mjs'
import { db } from '../db'
import { barcodes, offSnapshots, sharedSent } from '../db/schema'
import { addProduct } from '../test/db-fixtures'
import { computeCorrections, markSent, missingCount, restoreSent } from './share-store'

const nobody = new Map()

describe('computeCorrections', () => {
  it("met de côté un code qui n'est pas un EAN, sans bloquer les autres", async () => {
    await addProduct({ name: 'Acme carottes' }, ['3000000000014'])
    await addProduct({ name: 'Globex au code de lot' }, ['LOT-42'])
    await addProduct({ name: 'Initech américain' }, ['300000000001'])
    await db.insert(offSnapshots).values((await db.select().from(barcodes)).map((b) => ({ code: b.code, product: null })))

    const { items, skipped } = await computeCorrections(nobody)
    expect(items.map((i) => [i.name, i.entry.codes])).toEqual([
      ['Acme carottes', [{ code: '3000000000014', units: 1 }]],
      ['Initech américain', [{ code: '0300000000001', units: 1 }]],
    ])
    expect(skipped).toBe(1)
    expect(validate({ version: 1, products: items.map((i) => i.entry) })).toEqual([])
  })

  it("n'attend pas de fiche Open Food Facts pour un code qui n'est pas un EAN", async () => {
    await addProduct({}, ['LOT-42'])
    expect(await missingCount()).toBe(0)
    await addProduct({}, ['3000000000014'])
    expect(await missingCount()).toBe(1)
  })
})

describe('restoreSent', () => {
  it("rétablit les marques d'avant l'envoi, ou rien si une écriture échoue", async () => {
    const [a, b] = [await addProduct({ name: 'A' }), await addProduct({ name: 'B' })]
    const previous = [{ productId: a.id, fingerprint: 'avant', sentAt: '2026-12-01T10:00:00.000Z' }]
    await markSent([a, b].map((p) => ({ productId: p.id, fingerprint: 'envoi' })))

    await expect(restoreSent([a.id, b.id], [...previous, { ...previous[0], productId: 999 }])).rejects.toThrow()
    expect(await db.select().from(sharedSent)).toHaveLength(2)

    await restoreSent([a.id, b.id], previous)
    // Appuyé deux fois : même résultat
    await restoreSent([a.id, b.id], previous)
    expect(await db.select().from(sharedSent)).toEqual([{ ...previous[0], sentAt: new Date(previous[0].sentAt) }])
  })
})
