import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'

export type ToastKind = 'succes' | 'neutre' | 'erreur'
export type ToastInput = {
  kind?: ToastKind
  message: ReactNode
  action?: { label: string; onClick: () => void }
  duration?: number
}
type ToastItem = ToastInput & { id: number }

const ToastContext = createContext<(t: ToastInput) => void>(() => {})

export function useToast() {
  return useContext(ToastContext)
}

const SHORT_MS = 3000
// Avec un bouton : le temps de l'atteindre, au clavier ou au lecteur d'écran
const ACTION_MS = 8000

// File d'attente : un toast à la fois, en haut (loin du pouce), 3 s. Avec un
// bouton, 8 s, sauf si un autre message attend derrière ; jamais tant que le
// focus est dessus.
export function ToastProvider({ children }: { children: ReactNode }) {
  const [queue, setQueue] = useState<ToastItem[]>([])
  const [leaving, setLeaving] = useState(false)
  const nextId = useRef(1)
  const [focused, setFocused] = useState<number | null>(null)
  const current = queue[0]
  const waiting = queue.length > 1

  const show = useCallback((t: ToastInput) => {
    setQueue((q) => [...q, { ...t, id: nextId.current++ }])
  }, [])

  // Toast en train de partir : son bouton n'agit plus, et sa durée qui s'achève
  // au même moment n'emporte pas le suivant.
  const closing = useRef<number | null>(null)
  const dismiss = useCallback((id: number) => {
    if (closing.current === id) return false
    closing.current = id
    setLeaving(true)
    setTimeout(() => {
      setLeaving(false)
      setQueue((q) => q.filter((x) => x.id !== id))
    }, 200)
    return true
  }, [])

  useEffect(() => {
    if (!current || focused === current.id) return
    const ms = current.duration ?? (current.action && !waiting ? ACTION_MS : SHORT_MS)
    const t = setTimeout(() => dismiss(current.id), ms)
    return () => clearTimeout(t)
  }, [current, waiting, focused, dismiss])

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div className="toast-zone" aria-live="polite" aria-atomic="true">
        {current && (
          <div key={current.id} className={`toast toast--${current.kind ?? 'neutre'}${leaving ? ' is-leaving' : ''}`}>
            <span className="toast__msg">{current.message}</span>
            {current.action && (
              <button
                type="button"
                className="toast__action"
                disabled={leaving}
                onFocus={() => setFocused(current.id)}
                onBlur={() => setFocused(null)}
                onClick={() => {
                  if (dismiss(current.id)) current.action!.onClick()
                }}
              >
                {current.action.label}
              </button>
            )}
          </div>
        )}
      </div>
    </ToastContext.Provider>
  )
}
