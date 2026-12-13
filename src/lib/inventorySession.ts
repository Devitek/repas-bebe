import { useCallback, useEffect, useState } from 'react'

// Session d'inventaire en cours, gardée sur le téléphone (localStorage) :
// verrouiller l'écran, recharger ou quitter la page ne fait rien perdre.

export type InventoryLine = { productId: number; name: string; brand: string | null; imageUrl: string | null; count: number }

export type InventorySession = {
  startedAt: string
  /** Lignes comptées, la dernière scannée en premier. */
  lines: InventoryLine[]
}

const KEY = 'repas-bebe:inventaire'

export function readSession(): InventorySession | null {
  if (typeof localStorage === 'undefined') return null
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return null
    const s = JSON.parse(raw) as InventorySession
    return Array.isArray(s?.lines) ? s : null
  } catch {
    return null
  }
}

function writeSession(s: InventorySession | null) {
  if (s) localStorage.setItem(KEY, JSON.stringify(s))
  else localStorage.removeItem(KEY)
}

export const potTotal = (s: InventorySession | null) => s?.lines.reduce((n, l) => n + l.count, 0) ?? 0

export function useInventorySession() {
  // null tant que la page n'est pas hydratée (rendu serveur)
  const [session, setSession] = useState<InventorySession | null>(null)
  const [ready, setReady] = useState(false)
  useEffect(() => {
    setSession(readSession())
    setReady(true)
  }, [])

  const update = useCallback((fn: (s: InventorySession) => InventorySession) => {
    setSession((prev) => {
      const next = fn(prev ?? { startedAt: new Date().toISOString(), lines: [] })
      writeSession(next)
      return next
    })
  }, [])

  // Ajoute des pots à un produit (scan) ; la ligne remonte en tête
  const add = useCallback(
    (p: Omit<InventoryLine, 'count'>, units: number) =>
      update((s) => {
        const prev = s.lines.find((l) => l.productId === p.productId)
        const line = { ...p, count: (prev?.count ?? 0) + units }
        return { ...s, lines: [line, ...s.lines.filter((l) => l.productId !== p.productId)] }
      }),
    [update],
  )

  // Fixe le nombre de pots d'un produit (compteur) ; 0 retire la ligne
  const setCount = useCallback(
    (productId: number, count: number) =>
      update((s) => ({
        ...s,
        lines:
          count <= 0
            ? s.lines.filter((l) => l.productId !== productId)
            : s.lines.map((l) => (l.productId === productId ? { ...l, count } : l)),
      })),
    [update],
  )

  const start = useCallback(() => update((s) => s), [update])
  const clear = useCallback(() => {
    writeSession(null)
    setSession(null)
  }, [])

  return { session, ready, add, setCount, start, clear }
}
