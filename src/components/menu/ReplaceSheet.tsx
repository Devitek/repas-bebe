import { useEffect, useState } from 'react'
import { Plural, Trans, useLingui } from '@lingui/react/macro'
import { BottomSheet, Banner, CategoryBadge, RemarkTag, SkeletonRows, StatusBadge, Thumb } from '../ui'
import { getAlternatives } from '../../server/menu'
import { RatingTag } from '../rating/Rating'
import { dayName } from '../../lib/dates'
import type { Alternative, MenuEntry } from './types'

const VISIBLE = 5

// Feuille « Remplacer » : suggestion en tête, « N dispo », remarques en
// étiquettes, 5 lignes puis « Voir les N pots disponibles ».
export function ReplaceSheet({
  entry,
  validated,
  busy,
  onPick,
  onClose,
}: {
  entry: MenuEntry | null
  validated: boolean
  busy: boolean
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
    getAlternatives({ data: { entryId: entry.id } })
      .then((a) => !cancelled && setAlts(a))
      .catch(() => !cancelled && setError(true))
    return () => {
      cancelled = true
    }
  }, [entry?.id])

  const e = entry ?? shown
  if (!e) return null
  const slot = e.slot === 'midi' ? 'midi' : 'soir'
  const productName = e.productName
  const title = productName
    ? t`Remplacer « ${productName} »`
    : slot === 'midi'
      ? t`Remplacer le midi`
      : t`Remplacer le soir`
  const list = alts ? (showAll ? alts : alts.slice(0, VISIBLE)) : []
  const total = alts?.length ?? 0

  return (
    <BottomSheet
      open={!!entry}
      onClose={onClose}
      eyebrow={`${dayName(i18n, e.day)} · ${slot === 'midi' ? t`midi` : t`soir`}`}
      title={title}
      inlineDesktop
    >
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
        <div className="alt-list" role="list">
          {list.map(({ available, ...a }, i) => (
            <button
              type="button"
              role="listitem"
              key={a.productId}
              className={`alt${i === 0 ? ' alt--suggested' : ''}`}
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
                  {i === 0 && <StatusBadge kind="suggestion" />}
                  <CategoryBadge category={a.category} />
                  <RatingTag rating={a.rating} inMenus={a.inMenus} />
                  {a.notes.map((n) => {
                    const note = i18n._(n)
                    return <RemarkTag key={note}>{note}</RemarkTag>
                  })}
                </span>
              </span>
            </button>
          ))}
          {alts.length > VISIBLE && !showAll && (
            <button type="button" className="alt-more" onClick={() => setShowAll(true)}>
              <Plural value={total} one="Voir le # pot disponible" other="Voir les # pots disponibles" />
            </button>
          )}
        </div>
      )}
    </BottomSheet>
  )
}
