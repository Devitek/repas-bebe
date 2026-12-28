import { useCallback, useEffect, useRef, useState } from 'react'

// Enregistre le service worker (consultation hors ligne). En développement,
// Vite sert les fichiers autrement : on ne l'active qu'en production.
export function registerServiceWorker() {
  if (!import.meta.env.PROD || typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return
  void navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {
    // navigateur sans service worker ou contexte non sécurisé : l'app marche quand même
  })
}

/** Demande au service worker de garder une copie de cette page. */
export function cachePageForOffline(path: string) {
  if (!navigator.onLine) return
  navigator.serviceWorker?.controller?.postMessage({ type: 'cache-page', path })
}

/**
 * Efface les copies de pages et de lectures : elles sont rangées par adresse,
 * sans dire pour quel enfant elles ont été faites. À appeler quand il change.
 */
export async function clearOfflinePages() {
  if (typeof caches === 'undefined') return
  try {
    for (const key of await caches.keys()) if (key.startsWith('rb-pages-')) await caches.delete(key)
  } catch {
    // un échec ne doit pas empêcher de changer d'enfant
  }
}

// Après une navigation interne, garde une copie de la page (le chargement
// initial, lui, est copié au passage).
export function useCachePageForOffline(path: string) {
  const first = useRef(true)
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    cachePageForOffline(path)
  }, [path])
}

const CHECK_TIMEOUT_MS = 4000
const CHECK_EVERY_MS = 5000
const RETRY_MS = 10_000

// Le serveur et sa base répondent-ils ? Le service worker laisse passer /api/.
// Redirigé : session expirée derrière un proxy d'authentification.
async function serverAnswers(): Promise<boolean> {
  try {
    const res = await fetch('/api/ready', { cache: 'no-store', signal: AbortSignal.timeout(CHECK_TIMEOUT_MS) })
    return res.ok && !res.redirected
  } catch {
    return false
  }
}

/**
 * L'app a-t-elle accès au serveur ? Le téléphone peut avoir du réseau sans le
 * joindre (instance limitée au réseau de la maison) : l'app montre alors des
 * copies, et doit le dire. Rendu serveur : oui.
 *
 * Vérifié à l'ouverture, au retour au premier plan ou du réseau et pendant la
 * navigation ; puis régulièrement, app affichée, tant que le serveur manque.
 * `onReturn` : appelé quand il répond à nouveau.
 */
export function useOnline(path: string, onReturn: () => void): boolean {
  const [online, setOnline] = useState(true)
  const last = useRef({ online: true, at: 0, id: 0 })
  const onReturnRef = useRef(onReturn)
  onReturnRef.current = onReturn

  const check = useCallback(async () => {
    const id = ++last.current.id
    last.current.at = Date.now()
    const ok = navigator.onLine && (await serverAnswers())
    // Vérification plus récente en cours, ou app passée en arrière-plan (le
    // téléphone coupe ses requêtes) : ce résultat ne dit rien
    if (id !== last.current.id || document.visibilityState === 'hidden') return
    const back = ok && !last.current.online
    last.current.online = ok
    setOnline(ok)
    if (back) onReturnRef.current()
  }, [])

  useEffect(() => {
    const now = () => void check()
    const visible = () => {
      if (document.visibilityState === 'visible') now()
    }
    window.addEventListener('online', now)
    window.addEventListener('offline', now)
    document.addEventListener('visibilitychange', visible)
    return () => {
      window.removeEventListener('online', now)
      window.removeEventListener('offline', now)
      document.removeEventListener('visibilitychange', visible)
    }
  }, [check])

  // À l'ouverture, puis pendant la navigation
  useEffect(() => {
    if (Date.now() - last.current.at >= CHECK_EVERY_MS) void check()
  }, [path, check])

  useEffect(() => {
    if (online) return
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') void check()
    }, RETRY_MS)
    return () => clearInterval(timer)
  }, [online, check])

  return online
}
