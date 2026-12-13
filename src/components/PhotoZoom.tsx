import { useEffect, useId, useRef } from 'react'
import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useLingui } from '@lingui/react/macro'
import { PotIcon } from './ui'

// Photo en grand (voile sombre) : surtitre, nom, méta, puis deux actions.
export function PhotoZoom({
  open,
  src,
  eyebrow,
  title,
  meta,
  actions,
  onClose,
}: {
  open: boolean
  src: string | null
  eyebrow?: ReactNode
  title: ReactNode
  meta?: ReactNode
  actions?: ReactNode
  onClose: () => void
}) {
  const { t } = useLingui()
  const titleId = useId()
  const closeRef = useRef<HTMLButtonElement>(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  useEffect(() => {
    if (!open) return
    const back = document.activeElement as HTMLElement | null
    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onCloseRef.current()
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
      back?.focus?.()
    }
  }, [open])

  if (!open || typeof document === 'undefined') return null
  return createPortal(
    <div className="lightbox" role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <div className="lightbox__veil" onClick={onClose} aria-hidden="true" />
      <div className="lightbox__panel">
        <div className="lightbox__top">
          <button ref={closeRef} type="button" className="lightbox__close" onClick={onClose} aria-label={t`Fermer la photo`}>
            ✕
          </button>
        </div>
        <div className="lightbox__photo">{src ? <img src={src} alt="" /> : <PotIcon />}</div>
        <div className="lightbox__text">
          {eyebrow && <span className="lightbox__eyebrow">{eyebrow}</span>}
          <h2 id={titleId} className="lightbox__name">
            {title}
          </h2>
          {meta && <span className="lightbox__meta">{meta}</span>}
        </div>
        {actions && <div className="lightbox__actions">{actions}</div>}
      </div>
    </div>,
    document.body,
  )
}
