import { useEffect, useId, useRef } from 'react'
import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useLingui } from '@lingui/react/macro'
import { PotIcon } from './ui'
import { currentOrigin, giveFocusBack, keepTabInside, lockScroll, setOrigin } from '../lib/dialog'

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
  const panelRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  useEffect(() => {
    const panel = panelRef.current
    if (!open || !panel) return
    const origin = currentOrigin()
    setOrigin(panel, origin)
    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseRef.current()
      keepTabInside(e, panel)
    }
    document.addEventListener('keydown', onKey)
    const unlock = lockScroll()
    return () => {
      document.removeEventListener('keydown', onKey)
      unlock()
      giveFocusBack(panel, origin)
    }
  }, [open])

  if (!open || typeof document === 'undefined') return null
  return createPortal(
    <div ref={panelRef} className="lightbox" role="dialog" aria-modal="true" aria-labelledby={titleId}>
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
