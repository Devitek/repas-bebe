import { useEffect, useId, useRef } from 'react'
import { createPortal } from 'react-dom'
import { Link } from '@tanstack/react-router'
import { PotIcon } from '../ui'
import { buttonClass } from '../ui/Button'
import { dayName } from '../../lib/dates'
import type { MenuEntry } from './types'

// Photo en grand : surtitre « MERCREDI · MIDI », nom, « marque · contenance ·
// N en stock », puis « Voir la fiche produit » et « Remplacer ».
export function PhotoLightbox({
  entry,
  onClose,
  onReplace,
}: {
  entry: MenuEntry | null
  onClose: () => void
  onReplace: () => void
}) {
  const titleId = useId()
  const closeRef = useRef<HTMLButtonElement>(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  useEffect(() => {
    if (!entry) return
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
  }, [entry?.id])

  if (!entry || !entry.productId || typeof document === 'undefined') return null
  const slot = entry.slot === 'midi' ? 'midi' : 'soir'
  const meta = [
    entry.productBrand,
    entry.productUnitSize,
    entry.productStock != null ? `${entry.productStock} en stock` : null,
  ].filter(Boolean)

  return createPortal(
    <div className="lightbox" role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <div className="lightbox__veil" onClick={onClose} aria-hidden="true" />
      <div className="lightbox__panel">
        <div className="lightbox__top">
          <button ref={closeRef} type="button" className="lightbox__close" onClick={onClose} aria-label="Fermer la photo">
            ✕
          </button>
        </div>
        <div className="lightbox__photo">
          {entry.productImage ? <img src={entry.productImage} alt={entry.productName ?? ''} /> : <PotIcon />}
        </div>
        <div className="lightbox__text">
          <span className="lightbox__eyebrow">
            {dayName(entry.day)} · {slot}
          </span>
          <h2 id={titleId} className="lightbox__name">
            {entry.productName}
          </h2>
          {meta.length > 0 && <span className="lightbox__meta">{meta.join(' · ')}</span>}
        </div>
        <div className="lightbox__actions">
          <Link
            to="/produit/$id"
            params={{ id: String(entry.productId) }}
            search={{ from: 'menu' }}
            className={buttonClass('secondary', 'md', true, 'lightbox__btn-fiche')}
          >
            Voir la fiche produit
          </Link>
          <button type="button" className={buttonClass('secondary', 'md', true, 'lightbox__btn-replace')} onClick={onReplace}>
            Remplacer
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
