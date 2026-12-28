import { eq, sql } from 'drizzle-orm'
import { describe, expect, it } from 'vitest'
import { db } from '../db'
import { barcodes, dismissedDuplicates, menuEntries, menus, products } from '../db/schema'
import { createI18n } from '../lib/i18n'
import { addChild, addProduct, getPrefs, getProduct } from '../test/db-fixtures'
import { setChildPrefs } from './children-store'
import { mergeInto, registerCode, saveChanges } from './products-store'
import type { NewBarcode } from './products-store'

const fr = createI18n('fr')
const CODE_A = '3000000000014'
const CODE_B = '3000000000021'

describe('registerCode', () => {
  const pot: NewBarcode = {
    code: CODE_A,
    unitsPerPack: 2,
    newProduct: { name: 'Purée Acme', category: 'boeuf', slot: 'midi' },
  }
  const TAKEN = 'Ce code-barres est déjà enregistré.'

  it('crée le produit, son code et ses pots', async () => {
    const other = await addProduct({ name: 'Compote Globex' })
    expect(await registerCode({ ...pot, rejectedCandidateIds: [other.id] }, fr)).toMatchObject({ product: { stock: 2 }, added: 2 })
    expect(await db.select().from(barcodes)).toMatchObject([{ code: CODE_A, unitsPerPack: 2 }])
    expect(await db.select().from(dismissedDuplicates)).toHaveLength(1)
  })

  it('un second essai ne crée rien et n’ajoute pas de pots', async () => {
    await registerCode(pot, fr)
    await expect(registerCode(pot, fr)).rejects.toThrow(TAKEN)
    await expect(registerCode(pot, createI18n('en'))).rejects.toThrow('This barcode is already registered.')
    expect(await db.select().from(products)).toMatchObject([{ stock: 2 }])
  })

  it('deux appareils en même temps ne créent qu’un produit', async () => {
    for (let i = 0; i < 10; i++) {
      await db.delete(products)
      const results = await Promise.allSettled([registerCode(pot, fr), registerCode(pot, fr)])
      expect(results.map((r) => r.status).sort()).toEqual(['fulfilled', 'rejected'])
      expect(await db.select().from(products)).toMatchObject([{ stock: 2 }])
    }
  })

  it('rattache un code à un produit existant, en complétant ce qui lui manque', async () => {
    const existing = await addProduct({ stock: 3, unitSize: '130 g' }, [CODE_B])
    const data = { code: CODE_A, unitsPerPack: 4, existingProductId: existing.id, unitSize: '200 g', imageUrl: 'https://example.com/pot.jpg' }
    await registerCode(data, fr)
    expect(await getProduct(existing.id)).toMatchObject({ stock: 7, unitSize: '130 g', imageUrl: data.imageUrl })
    await expect(registerCode({ ...data, code: '3000000000038', existingProductId: 999 }, fr)).rejects.toThrow('Produit introuvable')
  })

  it('reconnaît un UPC-A enregistré sans son 0', async () => {
    await addProduct({}, ['300000000001'])
    await expect(registerCode({ ...pot, code: '0300000000001' }, fr)).rejects.toThrow(TAKEN)
  })
})

describe('mergeInto', () => {
  it('additionne les stocks et rattache codes, menus et refus', async () => {
    const lou = await addChild()
    const keep = await addProduct({ stock: 5 }, [CODE_A])
    const drop = await addProduct({ stock: 3 }, [CODE_B])
    const other = await addProduct({ name: 'Compote Globex' })
    const [menu] = await db.insert(menus).values({ childId: lou.id, weekStart: '2026-12-28' }).returning()
    await db.insert(menuEntries).values({ menuId: menu.id, day: '2026-12-28', slot: 'midi', productId: drop.id })
    await db.insert(dismissedDuplicates).values({ productA: drop.id, productB: other.id })

    expect(await mergeInto(keep.id, drop.id, fr)).toMatchObject({ id: keep.id, stock: 8 })
    expect(await getProduct(drop.id)).toBeUndefined()
    expect(await db.select().from(barcodes).where(eq(barcodes.productId, keep.id))).toHaveLength(2)
    expect(await db.select().from(menuEntries)).toMatchObject([{ productId: keep.id }])
    expect(await db.select().from(dismissedDuplicates)).toMatchObject([{ productA: keep.id, productB: other.id }])
  })

  it('complète le produit conservé avec les informations du doublon', async () => {
    const [lou, max] = [await addChild('Lou'), await addChild('Max')]
    const keep = await addProduct()
    const details = { brand: 'Initech Baby', unitSize: '200 g', minAgeMonths: 8, imageUrl: 'https://example.com/pot.jpg' }
    const drop = await addProduct(details)
    // Lou a déjà un avis sur le pot conservé, Max non
    await setChildPrefs(lou.id, keep.id, { rating: 'adore' })
    await setChildPrefs(lou.id, drop.id, { rating: 'bof', inMenus: false, ageAllowed: true })
    await setChildPrefs(max.id, drop.id, { ageAllowed: true })

    expect(await mergeInto(keep.id, drop.id, fr)).toMatchObject(details)
    expect(await getPrefs(keep.id)).toMatchObject([
      { childId: lou.id, rating: 'adore', inMenus: false, ageAllowed: true },
      { childId: max.id, rating: null, inMenus: true, ageAllowed: true },
    ])
  })

  it('garde les informations du produit conservé', async () => {
    const details = { brand: 'Globex Kids', unitSize: '130 g', minAgeMonths: 6 }
    const keep = await addProduct(details)
    const drop = await addProduct({ brand: 'Initech Baby', unitSize: '200 g', minAgeMonths: 12 })
    expect(await mergeInto(keep.id, drop.id, fr)).toMatchObject(details)
  })

  it("refuse un produit absent ou identique, sans rien changer", async () => {
    const pot = await addProduct({ stock: 2 }, [CODE_A])
    await expect(mergeInto(999, pot.id, fr)).rejects.toThrow('Produit à fusionner introuvable')
    await expect(mergeInto(pot.id, 999, fr)).rejects.toThrow('Produit à fusionner introuvable')
    await expect(mergeInto(pot.id, pot.id, createI18n('en'))).rejects.toThrow('Identical products')
    expect(await getProduct(pot.id)).toEqual(pot)
    expect(await db.select().from(barcodes)).toMatchObject([{ productId: pot.id }])
  })
})

describe('saveChanges', () => {
  it("n'efface pas ce qui a changé depuis l'ouverture de la fiche", async () => {
    const lou = await addChild()
    const pot = await addProduct({ stock: 5 }, [CODE_A])
    // Pendant que la fiche est ouverte : un pot scanné, une note, un pack corrigé
    await db.update(products).set({ stock: sql`${products.stock} + 1` })
    await setChildPrefs(lou.id, pot.id, { rating: 'adore', inMenus: false })
    await db.update(barcodes).set({ unitsPerPack: 4 })

    await saveChanges({ productId: pot.id, name: ' Purée Acme carottes douces ' }, null, fr)
    expect(await getProduct(pot.id)).toEqual({ ...pot, name: 'Purée Acme carottes douces', stock: 6 })
    expect(await getPrefs(pot.id)).toMatchObject([{ rating: 'adore', inMenus: false }])
    expect(await db.select().from(barcodes)).toMatchObject([{ unitsPerPack: 4 }])
  })

  it('enregistre tous les champs donnés', async () => {
    const [lou, max] = [await addChild('Lou'), await addChild('Max')]
    const pot = await addProduct({ brand: 'Acme Bébé' }, [CODE_A, CODE_B])
    await saveChanges(
      {
        productId: pot.id,
        brand: ' ',
        slot: 'soir',
        category: 'boeuf',
        stock: 7,
        codes: [{ code: CODE_B, unitsPerPack: 2 }],
        rating: 'bof',
        unitSize: '190 ML',
        minAgeMonths: 8,
        ageAllowed: [{ childId: max.id, allowed: true }],
      },
      lou.id,
      fr,
    )
    // Un pot du soir est toujours végétarien
    const expected = { brand: null, slot: 'soir', category: 'vege', stock: 7, unitSize: '190 ml', minAgeMonths: 8 }
    expect(await getProduct(pot.id)).toEqual({ ...pot, ...expected })
    expect(await getPrefs(pot.id)).toMatchObject([
      { childId: lou.id, rating: 'bof', ageAllowed: false },
      { childId: max.id, rating: null, ageAllowed: true },
    ])
    expect(await db.select().from(barcodes).orderBy(barcodes.code)).toMatchObject([{ unitsPerPack: 1 }, { unitsPerPack: 2 }])
  })

  it('accepte une note seule, sans toucher au produit', async () => {
    const lou = await addChild()
    const pot = await addProduct()
    await saveChanges({ productId: pot.id, rating: 'pas_aime' }, lou.id, fr)
    expect(await getProduct(pot.id)).toEqual(pot)
    expect(await getPrefs(pot.id)).toMatchObject([{ rating: 'pas_aime', inMenus: true }])
  })

  it('refuse un nom vide ou une contenance illisible, sans rien écrire', async () => {
    const pot = await addProduct()
    await expect(saveChanges({ productId: pot.id, name: ' ', stock: 9 }, null, fr)).rejects.toThrow('Le nom est obligatoire')
    await expect(saveChanges({ productId: pot.id, unitSize: 'deux', stock: 9 }, null, fr)).rejects.toThrow('Contenance illisible')
    expect(await getProduct(pot.id)).toEqual(pot)
  })
})
