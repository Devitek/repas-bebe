import { eq } from 'drizzle-orm'
import { describe, expect, it } from 'vitest'
import { db } from '../db'
import { children } from '../db/schema'
import { addChild, addProduct, getPrefs } from '../test/db-fixtures'
import { setChildPrefs, withChildPrefs } from './children-store'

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
