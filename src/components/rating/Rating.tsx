import { Trans, useLingui } from '@lingui/react/macro'
import type { Rating } from '../../db/schema'
import { RATING, RATING_ORDER } from '../../lib/ratings'

// Pastille d'avis d'une case du menu (44 px) : « ♥ Adoré », « ~ Bof »,
// « ✕ Pas aimé » ou « Noter » (contour pointillé). Ouvre la feuille de note.
export function RatingPill({
  rating,
  productName,
  onClick,
}: {
  rating: Rating | null
  productName: string
  onClick: () => void
}) {
  const { t, i18n } = useLingui()
  const r = rating ? RATING[rating] : null
  const label = r ? i18n._(r.label) : null
  return (
    <button
      type="button"
      className={`rpill${r ? '' : ' rpill--empty'}`}
      style={r ? { background: r.bg, color: r.ink } : undefined}
      onClick={onClick}
      aria-label={label ? t`Note de ${productName} : ${label}. Changer la note` : t`Noter ${productName}`}
    >
      {r ? (
        <>
          <span className="rpill__sym" aria-hidden="true">
            {r.symbol}
          </span>
          {label}
        </>
      ) : (
        <Trans>Noter</Trans>
      )}
    </button>
  )
}

// Petite pastille de note (Stock, Remplacer) ; « retiré des menus » si besoin.
export function RatingTag({ rating, inMenus = true }: { rating: Rating | null | undefined; inMenus?: boolean }) {
  const { i18n } = useLingui()
  const r = rating ? RATING[rating] : null
  return (
    <>
      {r && (
        <span className="rtag" style={{ background: r.bg, color: r.ink }}>
          <span aria-hidden="true">{r.symbol}</span> {i18n._(r.label)}
        </span>
      )}
      {!inMenus && (
        <span className="rtag rtag--off">
          <Trans>retiré des menus</Trans>
        </span>
      )}
    </>
  )
}

// Grille de 3 boutons de 56 px (carte « Il a aimé ? », fiche produit).
// `muted` : les choix non retenus sont en --sable (fiche produit).
export function RatingChoices({
  value,
  onChange,
  muted = false,
  disabled = false,
  label,
}: {
  value: Rating | null
  onChange: (r: Rating) => void
  muted?: boolean
  disabled?: boolean
  label: string
}) {
  const { i18n } = useLingui()
  return (
    <div className={`rchoices${muted ? ' rchoices--muted' : ''}`} role="radiogroup" aria-label={label}>
      {RATING_ORDER.map((k) => {
        const r = RATING[k]
        const on = value === k
        const colored = !muted || on
        return (
          <button
            key={k}
            type="button"
            role="radio"
            aria-checked={on}
            disabled={disabled}
            className={`rchoice${on ? ' is-on' : ''}`}
            style={colored ? { background: r.bg, color: r.ink, ['--ring' as string]: r.ink } : undefined}
            onClick={() => onChange(k)}
          >
            <span className="rchoice__sym" aria-hidden="true">
              {r.symbol}
            </span>
            {i18n._(r.label)}
          </button>
        )
      })}
    </div>
  )
}
