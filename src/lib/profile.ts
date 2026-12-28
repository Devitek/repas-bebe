// État des profils (enfants, enfant courant, mire à afficher) pour la route
// racine. Dans le navigateur, il est gardé en mémoire entre deux navigations
// et rechargé seulement après un changement (refreshProfile).
import type { AnyRouter } from '@tanstack/react-router'
import { getProfileState } from '../server/children'
import { clearCurrentChildCookie, setCurrentChildCookie } from './child'
import { cachePageForOffline, clearOfflinePages } from './pwa'

export type ProfileState = Awaited<ReturnType<typeof getProfileState>>

let cache: ProfileState | null = null

export async function loadProfile(): Promise<ProfileState> {
  // Côté serveur, jamais de cache : il serait partagé entre les requêtes
  if (typeof window === 'undefined') return getProfileState()
  cache ??= await getProfileState()
  return cache
}

/** Après un changement de profil ou d'enfant : recharge l'état et la page. */
export async function refreshProfile(router: AnyRouter) {
  cache = null
  await router.invalidate()
}

/** Choisit l'enfant courant (cookie de session) puis recharge. */
export async function chooseChild(router: AnyRouter, id: number) {
  setCurrentChildCookie(id)
  await clearOfflinePages()
  await refreshProfile(router)
  // La page affichée, elle, reste consultable hors ligne pour le nouvel enfant
  cachePageForOffline(router.state.location.href)
}

/** Oublie l'enfant courant (la mire s'affichera s'il y a plusieurs enfants). */
export async function forgetChild(router: AnyRouter) {
  clearCurrentChildCookie()
  await clearOfflinePages()
  await refreshProfile(router)
}

/** Pages utilisables sans enfant choisi (la mire, les réglages, le scan…). */
export function isChildFreePath(pathname: string): boolean {
  return /^\/(enfants|reglages|scan|api|manifest)(\/|\.|$)/.test(pathname)
}
