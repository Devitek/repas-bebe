import { useEffect, useId, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useLingui } from '@lingui/react/macro'

const ANIM_MS = 240
const SWIPE_CLOSE_PX = 90

// Feuille du bas : voile, poignée, balayage vers le bas, Échap.
// À partir de 900 px, elle devient un panneau latéral (CSS).
// `inlineDesktop` : sur ordinateur, panneau sans voile à côté du contenu
// (le Menu garde sa grille visible, comme la maquette M-D).
export function BottomSheet({
  open,
  onClose,
  title,
  eyebrow,
  children,
  footer,
  inlineDesktop = false,
  closeLabel,
  media,
  subtitle,
}: {
  open: boolean
  onClose: () => void
  title: ReactNode
  eyebrow?: ReactNode
  /** Vignette à gauche du titre (ex. feuille de note). */
  media?: ReactNode
  subtitle?: ReactNode
  children?: ReactNode
  footer?: ReactNode
  inlineDesktop?: boolean
  closeLabel?: string
}) {
  const { t } = useLingui()
  const titleId = useId()
  const [mounted, setMounted] = useState(open)
  const [leaving, setLeaving] = useState(false)
  const [drag, setDrag] = useState(0)
  const startY = useRef<number | null>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const returnFocus = useRef<HTMLElement | null>(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  // Montage / démontage : l'entrée est une animation CSS (au montage),
  // la sortie une classe `is-leaving` le temps de l'animation inverse.
  useEffect(() => {
    if (open) {
      returnFocus.current = document.activeElement as HTMLElement | null
      setLeaving(false)
      setMounted(true)
      return
    }
    if (!mounted) return
    setLeaving(true)
    setDrag(0)
    const timer = setTimeout(() => {
      setMounted(false)
      setLeaving(false)
      returnFocus.current?.focus?.()
    }, ANIM_MS)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  // Focus initial + Échap + piège de tabulation simple
  useEffect(() => {
    if (!open || !mounted) return
    const panel = panelRef.current
    panel?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        onCloseRef.current()
      }
      if (e.key === 'Tab' && panel && !inlineDesktop) {
        const f = panel.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea, [tabindex]:not([tabindex="-1"])',
        )
        if (f.length === 0) return
        const first = f[0]
        const last = f[f.length - 1]
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, mounted, inlineDesktop])

  // Bloque le défilement de la page derrière la feuille (mobile)
  useEffect(() => {
    if (!mounted || inlineDesktop) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [mounted, inlineDesktop])

  if (!mounted || typeof document === 'undefined') return null

  const onPointerDown = (e: React.PointerEvent) => {
    if (window.matchMedia('(min-width: 900px)').matches) return
    startY.current = e.clientY
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  }
  const onPointerMove = (e: React.PointerEvent) => {
    if (startY.current === null) return
    setDrag(Math.max(0, e.clientY - startY.current))
  }
  const onPointerUp = () => {
    if (startY.current === null) return
    startY.current = null
    if (drag > SWIPE_CLOSE_PX) onClose()
    else setDrag(0)
  }

  return createPortal(
    <div className={`sheet-root${leaving ? ' is-leaving' : ''}${inlineDesktop ? ' sheet-root--inline' : ''}`}>
      <div className="sheet-veil" onClick={onClose} aria-hidden="true" />
      <div
        ref={panelRef}
        className="sheet"
        role="dialog"
        aria-modal={inlineDesktop ? undefined : true}
        aria-labelledby={titleId}
        tabIndex={-1}
        style={drag ? { transform: `translateY(${drag}px)`, transition: 'none' } : undefined}
      >
        <div
          className="sheet__grip-zone"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        >
          <span className="sheet__grip" aria-hidden="true" />
          <div className="sheet__head">
            {media}
            <div className="sheet__titles">
              {eyebrow && <span className="sheet__eyebrow">{eyebrow}</span>}
              <h2 id={titleId} className="sheet__title">
                {title}
              </h2>
              {subtitle && <span className="sheet__subtitle">{subtitle}</span>}
            </div>
            <button type="button" className="sheet__close" onClick={onClose} aria-label={closeLabel ?? t`Fermer`}>
              ✕
            </button>
          </div>
        </div>
        <div className="sheet__body">{children}</div>
        {footer && <div className="sheet__footer">{footer}</div>}
      </div>
    </div>,
    document.body,
  )
}
