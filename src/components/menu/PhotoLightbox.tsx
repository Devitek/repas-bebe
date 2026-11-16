import { Link } from '@tanstack/react-router'
import { buttonClass } from '../ui/Button'
import { PhotoZoom } from '../PhotoZoom'
import { dayName } from '../../lib/dates'
import type { MenuEntry } from './types'

// Photo en grand depuis le menu : surtitre « MERCREDI · MIDI », nom,
// « marque · contenance · N en stock », puis « Voir la fiche produit » et
// « Remplacer ».
export function PhotoLightbox({
  entry,
  onClose,
  onReplace,
}: {
  entry: MenuEntry | null
  onClose: () => void
  /** Absent en lecture seule (semaine passée). */
  onReplace?: () => void
}) {
  const open = !!entry?.productId
  const meta = entry
    ? [entry.productBrand, entry.productUnitSize, entry.productStock != null ? `${entry.productStock} en stock` : null]
        .filter(Boolean)
        .join(' · ')
    : ''
  return (
    <PhotoZoom
      open={open}
      src={entry?.productImage ?? null}
      eyebrow={entry ? `${dayName(entry.day)} · ${entry.slot}` : undefined}
      title={entry?.productName}
      meta={meta || undefined}
      onClose={onClose}
      actions={
        entry?.productId ? (
          <>
            <Link
              to="/produit/$id"
              params={{ id: String(entry.productId) }}
              search={{ from: 'menu' }}
              className={buttonClass('secondary', 'md', true, 'lightbox__btn-fiche')}
            >
              Voir la fiche produit
            </Link>
            {onReplace && (
              <button type="button" className={buttonClass('secondary', 'md', true, 'lightbox__btn-replace')} onClick={onReplace}>
                Remplacer
              </button>
            )}
          </>
        ) : null
      }
    />
  )
}
