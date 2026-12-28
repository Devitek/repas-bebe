import { useRouteContext } from '@tanstack/react-router'
import type { ChildInfo } from './child'

/**
 * Profils chargés par la route racine : enfants, enfant courant (null s'il
 * faut passer par la mire) et s'il y en a plusieurs.
 */
export function useProfile(): { children: ChildInfo[]; current: ChildInfo | null; several: boolean } {
  const { profile } = useRouteContext({ from: '__root__' })
  // Absent, malgré le type, quand beforeLoad a échoué (base injoignable) : la
  // barre de navigation entoure aussi la page d'erreur.
  if (!profile) return { children: [], current: null, several: false }
  const current = profile.children.find((c) => c.id === profile.currentId) ?? null
  return { children: profile.children, current, several: profile.children.length > 1 }
}
