import { useState } from 'react'
import { useLingui } from '@lingui/react/macro'

export type ThumbSize = 44 | 48 | 52 | 64 | 104

// Photo Open Food Facts en petite taille pour les vignettes :
// …/front_fr.4.400.jpg → …/front_fr.4.200.jpg (même image, moins lourde).
function smallImage(url: string | null | undefined): string | null {
  if (!url) return null
  return url.replace(/\.(\d+)\.400\.jpg$/, '.$1.200.jpg')
}

// Vignette : photo OFF (object-fit cover sur --sable) ou pictogramme de pot.
// Avec `onZoom`, la vignette devient un bouton qui agrandit la photo
// (petit rond « + » en bas à droite).
export function Thumb({
  src,
  alt,
  size = 48,
  onZoom,
  zoomLabel,
  dimmed = false,
  full = false,
}: {
  src: string | null | undefined
  alt: string
  size?: ThumbSize
  onZoom?: () => void
  zoomLabel?: string
  dimmed?: boolean
  /** Image en taille d'origine (photo en grand, fiche). */
  full?: boolean
}) {
  const { t } = useLingui()
  const [broken, setBroken] = useState(false)
  const url = full ? src : smallImage(src)
  const content =
    url && !broken ? (
      <img src={url} alt={onZoom ? '' : alt} loading="lazy" onError={() => setBroken(true)} />
    ) : (
      <PotIcon />
    )
  const cls = `thumb thumb--${size}${dimmed ? ' is-dimmed' : ''}`
  if (onZoom) {
    return (
      <button type="button" className={`${cls} thumb--zoom`} onClick={onZoom} aria-label={zoomLabel ?? t`Agrandir la photo de ${alt}`}>
        {content}
        <span className="thumb__plus" aria-hidden="true">
          +
        </span>
      </button>
    )
  }
  return <span className={cls}>{content}</span>
}

// Pictogramme « pot sans photo » : rectangle arrondi, couvercle plus épais.
export function PotIcon() {
  return (
    <svg className="pot-icon" viewBox="0 0 20 24" aria-hidden="true">
      <rect x="2" y="5" width="16" height="17" rx="4" className="pot-icon__corps" />
      <rect x="3" y="1.5" width="14" height="4" rx="1.5" className="pot-icon__couvercle" />
    </svg>
  )
}
