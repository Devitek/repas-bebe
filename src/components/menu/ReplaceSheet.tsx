import { useEffect, useState } from 'react'
import { Plural, Trans, useLingui } from '@lingui/react/macro'
import { BottomSheet, Banner, CategoryBadge, RemarkTag, SkeletonRows, StatusBadge, Thumb } from '../ui'
import { getAlternatives } from '../../server/menu'
import { RatingTag } from '../rating/Rating'
import { dayLabel } from '../../lib/dates'
import { ageLabel } from '../../lib/child'
import type { Alternative, MenuEntry } from './types'
import { MenuIcon } from './icons'

const VISIBLE = 5

// Feuille « Remplacer » : suggestion en tête, « N dispo », remarques en
// étiquettes, 5 lignes puis « Voir les N pots disponibles ». Si l'âge de
// l'enfant est connu, les pots trop grands viennent après une séparation
// « Pas adaptés à … » (33a du brief n° 3).
// C'est aussi la feuille du repas (32a) : en haut, les actions du repas
// (« Pas servi » pour un repas passé ou du jour, « Pas à la maison » pour
// aujourd'hui et les jours à venir : côte à côte aujourd'hui), puis
// « Remplacer par… ».
export function ReplaceSheet({
  entry,
  validated,
  busy,
  ageMonths,
  childName,
  today = null,
  onAway,
  onNotServed,
  onPick,
  onClose,
}: {
  entry: MenuEntry | null
  validated: boolean
  busy: boolean
  /** Âge de l'enfant en mois, calculé sur le téléphone (null : inconnu, pas de filtre). */
  ageMonths: number | null
  childName: string
  /** Date du jour (AAAA-MM-JJ) : « aujourd'hui » dans le surtitre. */
  today?: string | null
  /** Action « Pas à la maison » (absente pour un repas passé). */
  onAway?: () => void
  /** Action « Pas servi » (repas passé ou du jour, avec un pot). */
  onNotServed?: () => void
  onPick: (alt: Alternative) => void
  onClose: () => void
}) {
  const { t, i18n } = useLingui()
  // La feuille garde le dernier créneau pendant l'animation de fermeture
  const [shown, setShown] = useState<MenuEntry | null>(entry)
  const [alts, setAlts] = useState<Alternative[] | null>(null)
  const [error, setError] = useState(false)
  const [showAll, setShowAll] = useState(false)

  useEffect(() => {
    if (!entry) return
    setShown(entry)
    setAlts(null)
    setError(false)
    setShowAll(false)
    let cancelled = false
    getAlternatives({ data: { entryId: entry.id, ageMonths: ageMonths ?? undefined } })
      .then((a) => !cancelled && setAlts(a))
      .catch(() => !cancelled && setError(true))
    return () => {
      cancelled = true
    }
  }, [entry?.id, ageMonths])

  const e = entry ?? shown
  if (!e) return null
  const slot = e.slot === 'midi' ? 'midi' : 'soir'
  const productName = e.productName
  const title = productName ?? (slot === 'midi' ? t`Remplacer le midi` : t`Remplacer le soir`)
  const dayText = dayLabel(i18n, e.day)
  const eyebrow =
    e.day === today
      ? slot === 'midi'
        ? t`${dayText} · midi · aujourd'hui`
        : t`${dayText} · soir · aujourd'hui`
      : slot === 'midi'
        ? t`${dayText} · midi`
        : t`${dayText} · soir`
  const hasActions = !!onAway || !!onNotServed
  // Pots adaptés à l'âge d'abord (suggestion en tête), puis les pots trop
  // grands non autorisés (le serveur les met en fin de liste), choisissables.
  const suited = alts?.filter((a) => !a.tooYoung) ?? []
  const tooBig = alts?.filter((a) => a.tooYoung) ?? []
  const list = showAll ? suited : suited.slice(0, VISIBLE)
  const total = suited.length
  const age = ageMonths != null ? ageLabel(i18n, ageMonths) : ''
  const sepTitle = t`Pas adaptés à ${childName} · ${age}`

  const row = ({ available, ...a }: Alternative, suggested: boolean) => (
    <li key={a.productId}>
      <button
        type="button"
        className={`alt${suggested ? ' alt--suggested' : ''}${a.tooYoung ? ' alt--too-big' : ''}`}
        disabled={busy}
        onClick={() => onPick({ ...a, available })}
      >
        <Thumb src={a.imageUrl} alt={a.name} size={44} />
        <span className="alt__body">
          <span className="alt__top">
            <span className="alt__name">{a.name}</span>
            <span className="alt__dispo">
              <Trans>{available} dispo</Trans>
            </span>
          </span>
          <span className="alt__tags">
            {suggested && <StatusBadge kind="suggestion" />}
            <CategoryBadge category={a.category} />
            <RatingTag rating={a.rating} inMenus={a.inMenus} />
            {a.notes.map((n, j) => {
              const note = i18n._(n)
              // Pot trop grand : la première remarque est « dès N mois »
              return a.tooYoung && j === 0 ? (
                <span key={note} className="remark remark--age">
                  {note}
                </span>
              ) : (
                <RemarkTag key={note}>{note}</RemarkTag>
              )
            })}
          </span>
        </span>
      </button>
    </li>
  )

  return (
    <BottomSheet
      open={!!entry}
      onClose={onClose}
      eyebrow={eyebrow}
      title={title}
      media={productName ? <Thumb src={e.productImage} alt="" size={52} /> : undefined}
      inlineDesktop
    >
      {hasActions && (
        <>
          {/* Une action : pleine largeur ; deux : côte à côte */}
          <div className="act-grid">
            {onNotServed && (
              <button type="button" className="act" onClick={onNotServed} disabled={busy}>
                <MenuIcon name="ban" size={22} />
                <span className="act__text">
                  <span className="act__title">
                    <Trans>Pas servi</Trans>
                  </span>
                  <span className="act__sub">
                    <Trans>repas sauté, autre chose…</Trans>
                  </span>
                </span>
              </button>
            )}
            {onAway && (
              <button type="button" className="act" onClick={onAway} disabled={busy}>
                <MenuIcon name="away" size={22} />
                <span className="act__text">
                  <span className="act__title">
                    <Trans>Pas à la maison</Trans>
                  </span>
                  <span className="act__sub">
                    <Trans>pas de pot ce jour-là</Trans>
                  </span>
                </span>
              </button>
            )}
          </div>
          <h3 className="meal-label">
            <Trans>Remplacer par…</Trans>
          </h3>
        </>
      )}
      {validated && (
        <Banner kind="info">
          <Trans>Menu validé : l'ancien pot sera remis en stock et le nouveau décompté.</Trans>
        </Banner>
      )}
      {error && (
        <Banner kind="erreur" lead={t`Pas de connexion.`}>
          <Trans>Les pots disponibles n'ont pas pu être chargés, réessaie dans un instant.</Trans>
        </Banner>
      )}
      {!alts && !error && <SkeletonRows count={3} />}
      {alts && alts.length === 0 && (
        <div className="alt-none">
          <span className="alt-none__title">
            <Trans>Aucun autre pot disponible pour ce créneau</Trans>
          </span>
          <span className="alt-none__text">
            {slot === 'midi' ? (
              <Trans>Scanne de nouveaux pots du midi pour avoir le choix.</Trans>
            ) : (
              <Trans>Scanne de nouveaux pots du soir pour avoir le choix.</Trans>
            )}
          </span>
        </div>
      )}
      {alts && alts.length > 0 && (
        <div className="alt-list">
          <ul className="alt-items">{list.map((a, i) => row(a, i === 0))}</ul>
          {suited.length > VISIBLE && !showAll && (
            <button type="button" className="alt-more" onClick={() => setShowAll(true)}>
              {tooBig.length > 0 ? (
                <Plural value={total} one="Voir le # pot adapté" other="Voir les # pots adaptés" />
              ) : (
                <Plural value={total} one="Voir le # pot disponible" other="Voir les # pots disponibles" />
              )}
            </button>
          )}
          {tooBig.length > 0 && (
            <>
              <div className="alt-sep">
                <span className="alt-sep__title" id="alt-too-big">
                  {sepTitle}
                </span>
                <span className="alt-sep__help">
                  <Trans>Jamais tirés au sort. Tu peux quand même les choisir ici, ou les autoriser sur leur fiche.</Trans>
                </span>
              </div>
              <ul className="alt-items" aria-labelledby="alt-too-big">
                {tooBig.map((a) => row(a, false))}
              </ul>
            </>
          )}
        </div>
      )}
    </BottomSheet>
  )
}
