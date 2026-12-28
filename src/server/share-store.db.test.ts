import { describe, expect, it } from 'vitest'
import { validate } from '../../shared-data/lib.mjs'
import { db } from '../db'
import { barcodes, offSnapshots } from '../db/schema'
import { addProduct } from '../test/db-fixtures'
import { computeCorrections, missingCount } from './share-store'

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
