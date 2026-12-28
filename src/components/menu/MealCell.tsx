import { Trans, useLingui } from '@lingui/react/macro'
import { CategoryBadge, RemarkTag, StatusBadge, Thumb } from '../ui'
import { dayName } from '../../lib/dates'
import { isFallback } from './types'
import { RatingPill } from '../rating/Rating'
import type { MenuEntry } from './types'
import { MenuIcon } from './icons'
import { NotServedBadge, skipReasonLabel } from './NotServedSheet'

// Case repas : trois cibles distinctes.
//  - la vignette agrandit la photo ;
//  - la pastille de note (à droite) ouvre « Il a aimé ? » ;
//  - le reste de la case ouvre la feuille du repas (« Remplacer », ou celle
//    d'un repas « Pas servi ») ; sauf semaine passée, en lecture seule :
//    `onReplace` absent.
// Repas pas à la maison (`away`) : un bloc calme remplace vignette et nom, sans
// pastille de note ; le toucher ouvre la feuille « Pas à la maison » (`onAway`,
// absent pour un repas passé).
// Le bouton principal couvre toute la case (::before), la vignette passe
// au-dessus.
export function MealCell({
  entry,
  selected,
  showSlotLabel = true,
  childAgeMonths = null,
  away = null,
  reintegrated = false,
  onAway,
  onReplace,
  skipOnly = false,
  onZoom,
  onRate,
}: {
  entry: MenuEntry
  selected: boolean
  showSlotLabel?: boolean
  /** Âge de l'enfant en mois (null : inconnu sur ce téléphone). */
  childAgeMonths?: number | null
  /** Pas à la maison : exclu cette semaine (`adjusted`) ou d'après le planning (son nom, null s'il a été supprimé). */
  away?: { adjusted: boolean; planningName: string | null } | null
  /** À la maison cette semaine alors que le planning le met dehors. */
  reintegrated?: boolean
  onAway?: () => void
  onReplace?: () => void
  /** Semaine passée : la case n'ouvre que « Pas servi ». */
  skipOnly?: boolean
  onZoom: () => void
  onRate: () => void
}) {
  const { t, i18n } = useLingui()
  const slot = entry.slot === 'midi' ? 'midi' : 'soir'
  const day = dayName(i18n, entry.day)
  // Lecteurs d'écran : ce que fait la case, en plus de son contenu
  const action = (
    <span className="sr-only">
      {skipOnly
        ? slot === 'midi'
          ? t`Marquer « Pas servi » le midi de ${day}`
          : t`Marquer « Pas servi » le soir de ${day}`
        : slot === 'midi'
          ? t`Remplacer le midi de ${day}`
          : t`Remplacer le soir de ${day}`}
    </span>
  )
  if (away) {
    const planningName = away.planningName
    const content = (
      <>
        <MenuIcon name="away" />
        <span className="away__text">
          <span>
            <Trans>Pas à la maison</Trans>
          </span>
          <span className="away__sub">
            {away.adjusted ? (
              <Trans>exclu cette semaine</Trans>
            ) : planningName ? (
              <Trans>planning « {planningName} »</Trans>
            ) : (
              <Trans>planning supprimé</Trans>
            )}
          </span>
        </span>
      </>
    )
    const awayLabel = slot === 'midi' ? t`Midi de ${day} : pas à la maison` : t`Soir de ${day} : pas à la maison`
    const cls = `away${away.adjusted ? ' away--adj' : ''}`
    return (
      <div className={`cell cell--away${selected ? ' is-selected' : ''}${onAway ? '' : ' is-readonly'}`}>
        {showSlotLabel && <span className="cell__slot">{slot === 'midi' ? <Trans>Midi</Trans> : <Trans>Soir</Trans>}</span>}
        {onAway ? (
          <button type="button" className={`cell__main ${cls}`} onClick={onAway} aria-label={awayLabel}>
            {content}
          </button>
        ) : (
          <div className={`cell__main ${cls}`}>{content}</div>
        )}
      </div>
    )
  }
  const productName = entry.productName
  // Repas « Pas servi » (30a, lundi soir) : vignette atténuée, nom en
  // --texte-2, pastille neutre, motif et note ; pas de pastille de note.
  // Le toucher ouvre sa feuille (32d).
  if (entry.skipReason && productName) {
    const reason = skipReasonLabel(i18n, entry.skipReason)
    const note = entry.skipNote
    const why = note ? t`${reason} · « ${note} »` : reason
    const content = (
      <>
        <span className="cell__name">{productName}</span>
        <span className="cell__meta">
          <NotServedBadge />
        </span>
        <span className="cell__why">{why}</span>
      </>
    )
    return (
      <div className={`cell cell--ns${selected ? ' is-selected' : ''}${onReplace ? '' : ' is-readonly'}`}>
        {showSlotLabel && <span className="cell__slot">{slot === 'midi' ? <Trans>Midi</Trans> : <Trans>Soir</Trans>}</span>}
        <Thumb
          src={entry.productImage}
          alt={productName}
          size={48}
          dimmed
          onZoom={onZoom}
          zoomLabel={t`Agrandir la photo de ${productName}`}
        />
        {onReplace ? (
          <button type="button" className="cell__main" onClick={onReplace}>
            {content}
          </button>
        ) : (
          <div className="cell__main">{content}</div>
        )}
      </div>
    )
  }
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
          <button type="button" className="cell__main cell__empty" onClick={onReplace}>
            <span>
              <Trans>Aucun pot disponible</Trans>
            </span>
            {action}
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
                  {reintegrated && (
                    <span className="remark remark--adj">
                      <MenuIcon name="undo" size={14} />
                      <Trans>réintégré</Trans>
                    </span>
                  )}
                  {allowedAge !== null && <RemarkTag>{t`dès ${allowedAge} mois · autorisé`}</RemarkTag>}
                </span>
              </>
            )
            return onReplace ? (
              <button type="button" className="cell__main" onClick={onReplace}>
                {content}
                {action}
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
