import { useEffect, useRef, useState } from 'react'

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

// État de la connexion du téléphone (rendu serveur : en ligne).
export function useOnline(): boolean {
  const [online, setOnline] = useState(true)
  useEffect(() => {
    const update = () => setOnline(navigator.onLine)
    update()
    window.addEventListener('online', update)
    window.addEventListener('offline', update)
    return () => {
      window.removeEventListener('online', update)
      window.removeEventListener('offline', update)
    }
  }, [])
  return online
}
