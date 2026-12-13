import { Trans, useLingui } from '@lingui/react/macro'
import { CategoryBadge, RemarkTag, StatusBadge, Thumb } from '../ui'
import { dayName } from '../../lib/dates'
import { isFallback } from './types'
import { RatingPill } from '../rating/Rating'
import type { MenuEntry } from './types'

// Case repas : trois cibles distinctes.
//  - la vignette agrandit la photo ;
//  - la pastille de note (à droite) ouvre « Il a aimé ? » ;
//  - le reste de la case ouvre la feuille « Remplacer » (sauf semaine passée,
//    en lecture seule : `onReplace` absent).
// Le bouton principal couvre toute la case (::before), la vignette passe
// au-dessus.
export function MealCell({
  entry,
  selected,
  showSlotLabel = true,
  childAgeMonths = null,
  onReplace,
  onZoom,
  onRate,
}: {
  entry: MenuEntry
  selected: boolean
  showSlotLabel?: boolean
  /** Âge de l'enfant en mois (null : inconnu sur ce téléphone). */
  childAgeMonths?: number | null
  onReplace?: () => void
  onZoom: () => void
  onRate: () => void
}) {
  const { t, i18n } = useLingui()
  const slot = entry.slot === 'midi' ? 'midi' : 'soir'
  const day = dayName(i18n, entry.day)
  const replaceLabel = slot === 'midi' ? t`Remplacer le midi de ${day}` : t`Remplacer le soir de ${day}`
  const productName = entry.productName
  const empty = !entry.productName
  // Pot plus grand que l'enfant mais autorisé sur sa fiche : l'étiquette
  // explique sa présence (seulement si l'âge de l'enfant est connu ici).
  const minAge = entry.productMinAge
  const allowedAge =
    childAgeMonths != null && minAge != null && minAge > childAgeMonths && entry.productAgeAllowed ? minAge : null
  return (
    <div className={`cell${selected ? ' is-selected' : ''}${empty ? ' is-empty' : ''}${onReplace ? '' : ' is-readonly'}`}>
      {showSlotLabel && <span className="cell__slot">{slot === 'midi' ? <Trans>Midi</Trans> : <Trans>Soir</Trans>}</span>}
      {empty ? (
        onReplace ? (
          <button type="button" className="cell__main cell__empty" onClick={onReplace} aria-label={replaceLabel}>
            <Trans>Aucun pot disponible</Trans>
          </button>
        ) : (
          <div className="cell__main cell__empty">
            <Trans>Aucun pot</Trans>
          </div>
        )
      ) : (
        <>
          <Thumb
            src={entry.productImage}
            alt={entry.productName!}
            size={48}
            onZoom={onZoom}
            zoomLabel={t`Agrandir la photo de ${productName}`}
          />
          {(() => {
            const content = (
              <>
                <span className="cell__name">{entry.productName}</span>
                <span className="cell__meta">
                  {entry.productBrand && <span className="cell__brand">{entry.productBrand}</span>}
                  <CategoryBadge category={entry.productCategory} />
                  {isFallback(entry) && <StatusBadge kind="fallback" />}
                  {allowedAge !== null && <RemarkTag>{t`dès ${allowedAge} mois · autorisé`}</RemarkTag>}
                </span>
              </>
            )
            return onReplace ? (
              <button type="button" className="cell__main" onClick={onReplace} aria-label={replaceLabel}>
                {content}
              </button>
            ) : (
              <div className="cell__main">{content}</div>
            )
          })()}
          <RatingPill rating={entry.productRating} productName={entry.productName!} onClick={onRate} />
        </>
      )}
    </div>
  )
}
