import { Link } from '@tanstack/react-router'
import { Trans, useLingui } from '@lingui/react/macro'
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
  const { t, i18n } = useLingui()
  const open = !!entry?.productId
  const stock = entry?.productStock
  const meta = entry
    ? [entry.productBrand, entry.productUnitSize, stock != null ? t`${stock} en stock` : null]
        .filter(Boolean)
        .join(' · ')
    : ''
  return (
    <PhotoZoom
      open={open}
      src={entry?.productImage ?? null}
      eyebrow={entry ? `${dayName(i18n, entry.day)} · ${entry.slot === 'midi' ? t`midi` : t`soir`}` : undefined}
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
              <Trans>Voir la fiche produit</Trans>
            </Link>
            {onReplace && (
              <button type="button" className={buttonClass('secondary', 'md', true, 'lightbox__btn-replace')} onClick={onReplace}>
                <Trans>Remplacer</Trans>
              </button>
            )}
          </>
        ) : null
      }
    />
  )
}
