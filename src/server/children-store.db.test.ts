import { eq } from 'drizzle-orm'
import { describe, expect, it } from 'vitest'
import { db } from '../db'
import { children } from '../db/schema'
import { addChild, addProduct, getPrefs } from '../test/db-fixtures'
import { ensureFirstChild, listChildren, setChildPrefs, withChildPrefs } from './children-store'

describe('ensureFirstChild', () => {
  it('ne crée qu’un enfant quand deux appareils ouvrent une base neuve', async () => {
    for (let i = 0; i < 10; i++) {
      await db.delete(children)
      const results = await Promise.all([1, 2, 3].map(() => ensureFirstChild(() => 'Bébé')))
      const all = await listChildren()
      expect(all).toMatchObject([{ name: 'Bébé', avatar: 'renard' }])
      expect(results).toEqual([all, all, all])
    }
  })

  it('garde les enfants déjà là', async () => {
    const lou = await addChild('Lou')
    expect(await ensureFirstChild(() => 'Bébé')).toEqual([lou])
  })
})

describe('setChildPrefs', () => {
  it('écrit puis relit la note de chaque enfant', async () => {
    const [lou, max] = [await addChild('Lou'), await addChild('Max')]
    const pot = await addProduct()
    await setChildPrefs(lou.id, pot.id, { rating: 'adore' })
    expect(await withChildPrefs(lou.id, [pot])).toEqual([{ ...pot, rating: 'adore', inMenus: true, ageAllowed: false }])
    expect(await withChildPrefs(max.id, [pot])).toEqual([{ ...pot, rating: null, inMenus: true, ageAllowed: false }])
  })

  it('ne change que ce qui est donné', async () => {
    const lou = await addChild()
    const pot = await addProduct()
    await setChildPrefs(lou.id, pot.id, { rating: 'bof', ageAllowed: true })
    await setChildPrefs(lou.id, pot.id, { inMenus: false })
    await setChildPrefs(lou.id, pot.id, {})
    expect(await getPrefs(pot.id)).toEqual([
      { childId: lou.id, productId: pot.id, rating: 'bof', inMenus: false, ageAllowed: true },
    ])
    await setChildPrefs(lou.id, pot.id, { rating: null })
    expect(await getPrefs(pot.id)).toMatchObject([{ rating: null, inMenus: false }])
  })

  it("disparaît avec le profil de l'enfant", async () => {
    const lou = await addChild()
    const pot = await addProduct()
    await setChildPrefs(lou.id, pot.id, { rating: 'adore' })
    await db.delete(children).where(eq(children.id, lou.id))
    expect(await getPrefs(pot.id)).toEqual([])
  })
})
