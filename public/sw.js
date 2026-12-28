// Service worker de Repas Bébé : consultation hors ligne.
//
// - Pages et lectures (fonctions serveur GET) : réseau d'abord, copie locale
//   si le réseau ne répond pas ou si le serveur est en erreur → le menu, le
//   stock et les fiches déjà vus restent consultables sans connexion. En
//   ligne, on a toujours les données à jour.
// - Fichiers de l'app (/assets/, nom avec empreinte) : copie locale d'abord.
// - Icônes, manifeste, polices : copie locale, rafraîchie en arrière-plan.
// - Écritures (POST) et /api/ : jamais interceptées.

const VERSION = 'v4'
const PAGES = `rb-pages-${VERSION}`
const ASSETS = `rb-assets-${VERSION}`
const MAX_ASSETS = 150
const NETWORK_TIMEOUT_MS = 4000
const OFFLINE_PAGE = '/offline.html'

self.addEventListener('install', (event) => {
  event.waitUntil(precache())
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) {
        if (key.startsWith('rb-') && key !== PAGES && key !== ASSETS) await caches.delete(key)
      }
      await self.clients.claim()
    })(),
  )
})

// Le menu et les fichiers qu'il charge, pour que l'app s'ouvre hors ligne
// dès la première installation.
async function precache() {
  const assets = await caches.open(ASSETS)
  await assets.addAll([OFFLINE_PAGE, '/manifest.json', '/icon-192.png', '/icon-512.png', '/favicon-32.png'])
  try {
    const pages = await caches.open(PAGES)
    const res = await fetch('/', { credentials: 'same-origin' })
    if (!res.ok) return
    // Redirigé (plusieurs enfants, aucun choisi) : le navigateur refuserait
    // d'ouvrir cette copie ; on garde quand même les fichiers de la page
    if (!res.redirected) await pages.put('/', res.clone())
    const html = await res.text()
    const urls = [...html.matchAll(/(?:href|src)="(\/assets\/[^"]+)"/g)].map((m) => m[1])
    await assets.addAll([...new Set(urls)])
  } catch {
    // hors ligne pendant l'installation : la copie se fera à la prochaine visite
  }
}

// Pages atteintes par navigation interne (sans chargement HTML) : l'app
// demande d'en garder une copie, pour pouvoir les rouvrir hors ligne.
self.addEventListener('message', (event) => {
  const data = event.data
  if (data?.type !== 'cache-page' || typeof data.path !== 'string') return
  if (!data.path.startsWith('/') || data.path.startsWith('/api/') || data.path.startsWith('//')) return
  event.waitUntil(
    (async () => {
      try {
        // Cache ouvert avant la requête : si l'enfant change entre-temps, l'app
        // efface ce cache et une réponse tardive ne revient pas dans le nouveau
        const cache = await caches.open(PAGES)
        const res = await fetch(data.path, { credentials: 'same-origin', headers: { accept: 'text/html' } })
        if (res.ok && !res.redirected && (res.headers.get('content-type') ?? '').includes('text/html')) {
          await cache.put(data.path, res)
        }
      } catch {
        // hors ligne : rien à copier
      }
    })(),
  )
})

self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)

  if (url.origin === self.location.origin) {
    if (url.pathname.startsWith('/api/') || url.pathname === '/sw.js') return
    if (url.pathname.startsWith('/assets/')) return event.respondWith(cacheFirst(req))
    if (req.mode === 'navigate') return event.respondWith(page(req, url))
    // Lecture sans réseau ni copie : erreur réseau, que l'app traite comme
    // « Pas de connexion · Réessayer »
    if (url.pathname.startsWith('/_serverFn/'))
      return event.respondWith(networkFirst(req, req).then((r) => r ?? Response.error()))
    if (/\.(png|json|ico|svg|webmanifest|html)$/.test(url.pathname)) return event.respondWith(staleWhileRevalidate(req))
    return
  }
  // Polices Google (Figtree, JetBrains Mono)
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    event.respondWith(staleWhileRevalidate(req))
  }
})

// Pages : réseau d'abord ; sinon la dernière version vue de cette page
// (clé = chemin + paramètres, ex. /?semaine=2026-11-23) ; sinon la page
// « hors connexion ».
async function page(req, url) {
  return (
    (await networkFirst(req, url.pathname + url.search)) ??
    (await caches.match(OFFLINE_PAGE)) ??
    new Response('Hors connexion', { status: 503, headers: { 'content-type': 'text/plain; charset=utf-8' } })
  )
}

async function networkFirst(req, key) {
  // À ouvrir avant la requête (voir le message « cache-page »)
  const cache = await caches.open(PAGES)
  const network = fetch(req)
    .then(async (res) => {
      const failed = await isServerError(res)
      if (res.ok && !failed) await cache.put(key, res.clone())
      return { res, failed }
    })
    .catch(() => null)
  // Réseau lent ou serveur injoignable : on ne laisse pas l'écran vide
  const timeout = new Promise((r) => setTimeout(() => r('timeout'), NETWORK_TIMEOUT_MS))
  const first = await Promise.race([network, timeout])
  if (first && first !== 'timeout' && !first.failed) return first.res
  // Pas de réponse, ou erreur du serveur (base arrêtée) : la copie, s'il y en a une
  const cached = await cache.match(key)
  if (cached) return cached
  return (await network)?.res ?? null // réponse tardive du réseau, ou null : ni réseau ni copie
}

// Une fonction serveur qui échoue répond 200 : TanStack Start met l'erreur dans
// le corps, un objet dont la seule clé est « error » (« result » si tout va bien).
async function isServerError(res) {
  if (res.status >= 500) return true
  if (!res.headers.get('x-tss-serialized')) return false
  try {
    return (await res.clone().json()).p.k[0] === 'error'
  } catch {
    return false // autre format : traité comme une réponse normale
  }
}

async function cacheFirst(req) {
  const cache = await caches.open(ASSETS)
  const cached = await cache.match(req)
  if (cached) return cached
  const res = await fetch(req)
  if (res.ok) {
    await cache.put(req, res.clone())
    trim(cache)
  }
  return res
}

async function staleWhileRevalidate(req) {
  const cache = await caches.open(ASSETS)
  const cached = await cache.match(req)
  const network = fetch(req)
    .then(async (res) => {
      if (res.ok || res.type === 'opaque') await cache.put(req, res.clone())
      return res
    })
    .catch(() => null)
  return cached ?? (await network) ?? new Response('', { status: 504 })
}

// Les fichiers des anciennes versions s'accumulent : on garde les plus récents.
async function trim(cache) {
  const keys = (await cache.keys()).filter((k) => new URL(k.url).pathname.startsWith('/assets/'))
  for (const k of keys.slice(0, Math.max(0, keys.length - MAX_ASSETS))) await cache.delete(k)
}
