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

// File d'attente : un toast à la fois, en haut (loin du pouce), 3 s.
export function ToastProvider({ children }: { children: ReactNode }) {
  const [queue, setQueue] = useState<ToastItem[]>([])
  const [leaving, setLeaving] = useState(false)
  const nextId = useRef(1)
  const current = queue[0]

  const show = useCallback((t: ToastInput) => {
    setQueue((q) => [...q, { ...t, id: nextId.current++ }])
  }, [])

  const dismiss = useCallback(() => {
    setLeaving(true)
    setTimeout(() => {
      setLeaving(false)
      setQueue((q) => q.slice(1))
    }, 200)
  }, [])

  useEffect(() => {
    if (!current) return
    const t = setTimeout(dismiss, current.duration ?? 3000)
    return () => clearTimeout(t)
  }, [current, dismiss])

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
                onClick={() => {
                  current.action!.onClick()
                  dismiss()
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
