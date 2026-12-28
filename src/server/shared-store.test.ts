import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const DATA = { version: 1, products: [{ codes: [{ code: '3000000000014', units: 1 }], name: 'Purée Acme' }] }
const MINUTE = 60_000

describe('loadIndex', () => {
  const network = vi.fn<() => Promise<Response>>()
  const down = async () => Promise.reject(new TypeError('fetch failed'))
  const up = async () => Response.json(DATA)
  let store: typeof import('./shared-store')

  beforeEach(async () => {
    vi.useFakeTimers({ now: new Date('2026-12-28T10:00:00Z') })
    vi.stubGlobal('fetch', network)
    network.mockReset().mockImplementation(down)
    vi.resetModules()
    store = await import('./shared-store')
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('après un échec, attend 15 minutes avant de redemander', async () => {
    for (let i = 0; i < 3; i++) expect(await store.loadIndex()).toBeNull()
    expect(network).toHaveBeenCalledTimes(1)
    vi.advanceTimersByTime(15 * MINUTE)
    network.mockImplementation(up)
    expect((await store.loadIndex())?.count).toBe(1)
    expect(network).toHaveBeenCalledTimes(2)
  })

  it("redemande tout de suite quand l'utilisateur le demande ou réactive la base", async () => {
    await store.loadIndex()
    await store.loadIndex({ force: true })
    expect(network).toHaveBeenCalledTimes(2)
    store.resetSharedCache()
    await store.loadIndex()
    expect(network).toHaveBeenCalledTimes(3)
  })

  it("garde l'ancienne version, et sa date, quand la mise à jour échoue", async () => {
    network.mockImplementation(up)
    await store.loadIndex()
    const { at } = store.peekIndex()!
    vi.advanceTimersByTime(25 * 60 * MINUTE)
    network.mockImplementation(down)
    for (let i = 0; i < 3; i++) expect((await store.loadIndex())?.count).toBe(1)
    expect(network).toHaveBeenCalledTimes(2)
    expect(store.peekIndex()?.at).toBe(at)
  })

  it('ne redemande pas une version de moins de 24 heures, même forcée', async () => {
    network.mockImplementation(up)
    await store.loadIndex()
    await store.loadIndex({ force: true })
    expect(network).toHaveBeenCalledTimes(1)
  })
})
