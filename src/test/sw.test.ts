import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { describe, expect, it } from 'vitest'

const PAGE = { method: 'GET', mode: 'navigate', url: 'https://repas.example/stock' }
const READ = { method: 'GET', mode: 'cors', url: 'https://repas.example/_serverFn/abc' }

// Charge public/sw.js avec un cache et un réseau simulés, puis lance une requête.
async function request(req: typeof PAGE, network: () => Promise<Response>, copy?: string) {
  const pages = new Map<unknown, Response>()
  // Clé d'une page : son chemin ; d'une lecture : la requête
  const key = req === PAGE ? '/stock' : req
  if (copy) pages.set(key, new Response(copy))
  const cache = {
    match: async (k: unknown) => pages.get(k)?.clone(),
    put: async (k: unknown, res: Response) => void pages.set(k, res),
  }
  let onFetch: (event: unknown) => void = () => {}
  const self = {
    location: { origin: 'https://repas.example' },
    addEventListener: (type: string, listener: typeof onFetch) => {
      if (type === 'fetch') onFetch = listener
    },
  }
  const caches = { open: async () => cache, match: async () => new Response('hors connexion') }
  runInNewContext(readFileSync('public/sw.js', 'utf8'), { self, caches, fetch: network, URL, Response, setTimeout })

  let answer: Promise<Response> | undefined
  onFetch({
    request: req,
    respondWith: (res: Promise<Response>) => (answer = res),
  })
  const res = await answer!
  return { status: res.status, text: await res.text(), copy: await pages.get(key)?.text() }
}

const openPage = async (network: () => Promise<Response>, copy?: string) => {
  const { status, text } = await request(PAGE, network, copy)
  return { status, text }
}

describe('service worker : pages', () => {
  const broken = async () => new Response('erreur', { status: 500 })

  it('sert la copie quand le serveur est en erreur', async () => {
    expect(await openPage(broken, 'copie')).toEqual({ status: 200, text: 'copie' })
  })

  it("laisse passer l'erreur du serveur sans copie", async () => {
    expect(await openPage(broken)).toEqual({ status: 500, text: 'erreur' })
  })

  it('préfère la réponse du serveur quand il va bien, même « introuvable »', async () => {
    expect(await openPage(async () => new Response('à jour'), 'copie')).toEqual({ status: 200, text: 'à jour' })
    expect(await openPage(async () => new Response('absent', { status: 404 }), 'copie')).toEqual({ status: 404, text: 'absent' })
  })

  it('sert la copie sans réseau, sinon la page hors connexion', async () => {
    const offline = async () => Promise.reject(new TypeError('Failed to fetch'))
    expect((await openPage(offline, 'copie')).text).toBe('copie')
    expect((await openPage(offline)).text).toBe('hors connexion')
  })
})

// Copies faites hors du chargement d'une page : à l'installation, et à la
// demande de l'app (message « cache-page »)
describe('service worker : copies', () => {
  function load(network: (url: string) => Promise<Response>) {
    const store = new Map<string, Map<string, Response>>()
    const caches = {
      open: async (name: string) => {
        const entries = store.get(name) ?? new Map<string, Response>()
        store.set(name, entries)
        return {
          put: async (key: string, res: Response) => void entries.set(key, res),
          addAll: async (urls: string[]) => urls.forEach((u) => entries.set(u, new Response())),
        }
      },
      delete: async (name: string) => store.delete(name),
    }
    const listeners: Record<string, (event: unknown) => void> = {}
    const self = {
      location: { origin: 'https://repas.example' },
      addEventListener: (type: string, listener: (event: unknown) => void) => (listeners[type] = listener),
      skipWaiting: () => {},
    }
    runInNewContext(readFileSync('public/sw.js', 'utf8'), { self, caches, fetch: network, URL, Response, setTimeout })
    const send = async (type: string, data?: unknown) => {
      let done: Promise<unknown> | undefined
      listeners[type]({ data, waitUntil: (p: Promise<unknown>) => (done = p) })
      await done
    }
    const copies = (prefix: string) =>
      [...store].filter(([name]) => name.startsWith(prefix)).flatMap(([, entries]) => [...entries.keys()])
    return { store, send, copies }
  }
  const html = (redirected: boolean) => {
    const res = new Response('<script src="/assets/app.js"></script>', { headers: { 'content-type': 'text/html' } })
    return Object.defineProperty(res, 'redirected', { value: redirected })
  }

  it("à l'installation, ne copie pas une page redirigée mais garde ses fichiers", async () => {
    const direct = load(async () => html(false))
    await direct.send('install')
    expect(direct.copies('rb-pages-')).toEqual(['/'])
    const redirected = load(async () => html(true))
    await redirected.send('install')
    expect(redirected.copies('rb-pages-')).toEqual([])
    expect(redirected.copies('rb-assets-')).toContain('/assets/app.js')
  })

  it('à la demande, ne copie pas une page redirigée', async () => {
    const direct = load(async () => html(false))
    await direct.send('message', { type: 'cache-page', path: '/stock' })
    expect(direct.copies('rb-pages-')).toEqual(['/stock'])
    const redirected = load(async () => html(true))
    await redirected.send('message', { type: 'cache-page', path: '/stock' })
    expect(redirected.copies('rb-pages-')).toEqual([])
  })

  it("oublie une réponse arrivée après un changement d'enfant", async () => {
    const sw = load(async () => {
      for (const name of [...sw.store.keys()]) sw.store.delete(name) // l'app efface les copies
      return html(false)
    })
    await sw.send('message', { type: 'cache-page', path: '/stock' })
    expect(sw.copies('rb-pages-')).toEqual([])
  })
})

describe('service worker : lectures (fonctions serveur)', () => {
  // Réponses de TanStack Start, statut 200 dans les deux cas
  const answer = (key: string) => {
    const body = `{"t":10,"i":0,"p":{"k":["${key}"],"v":[{"t":2,"s":0}]},"o":0}`
    return { body, send: async () => new Response(body, { headers: { 'x-tss-serialized': 'true' } }) }
  }

  it("sert la copie, sans l'écraser, quand la lecture échoue", async () => {
    expect(await request(READ, answer('error').send, 'copie')).toEqual({ status: 200, text: 'copie', copy: 'copie' })
  })

  it("rend l'erreur, sans la copier, quand il n'y a pas de copie", async () => {
    const { body, send } = answer('error')
    expect(await request(READ, send)).toEqual({ status: 200, text: body, copy: undefined })
  })

  it('sert et copie une lecture réussie', async () => {
    const { body, send } = answer('result')
    expect(await request(READ, send, 'copie')).toEqual({ status: 200, text: body, copy: body })
  })
})
