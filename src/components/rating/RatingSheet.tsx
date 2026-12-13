import { useEffect, useState } from 'react'
import { Trans, useLingui } from '@lingui/react/macro'
import { BottomSheet, Button, Thumb } from '../ui'
import type { Rating } from '../../db/schema'
import { RATING, RATING_ORDER } from '../../lib/ratings'
import { useRatingChild } from './Rating'

export type RatingTarget = {
  productId: number
  name: string
  brand: string | null
  imageUrl: string | null
  rating: Rating | null
}

// Feuille « Il a aimé ? » : 3 boutons de 60 px + « Effacer la note ».
// Enregistrement immédiat (géré par l'appelant).
export function RatingSheet({
  target,
  busy,
  onRate,
  onClose,
}: {
  target: RatingTarget | null
  busy: boolean
  onRate: (rating: Rating | null) => void
  onClose: () => void
}) {
  const { t, i18n } = useLingui()
  // plusieurs enfants : la note est celle de l'enfant courant, on le nomme
  const kid = useRatingChild()
  const kidName = kid?.name ?? ''
  // garde le dernier pot affiché pendant l'animation de fermeture
  const [shown, setShown] = useState(target)
  useEffect(() => {
    if (target) setShown(target)
  }, [target])
  const p = target ?? shown
  if (!p) return null
  const current = p.rating ? RATING[p.rating] : null
  const name = p.name
  const currentLabel = current ? i18n._(current.label) : null

  return (
    <BottomSheet
      open={!!target}
      onClose={onClose}
      eyebrow={t`Note du pot`}
      title={kid ? t`${kidName} a aimé ?` : t`Il a aimé ?`}
      subtitle={[p.name, p.brand].filter(Boolean).join(' · ')}
      media={<Thumb src={p.imageUrl} alt={p.name} size={52} />}
    >
      <div className="rsheet" role="radiogroup" aria-label={t`Note de ${name}`}>
        {RATING_ORDER.map((k) => {
          const r = RATING[k]
          const on = p.rating === k
          return (
            <button
              key={k}
              type="button"
              role="radio"
              aria-checked={on}
              disabled={busy}
              className={`rsheet__opt${on ? ' is-on' : ''}`}
              style={{ background: r.bg, color: r.ink, ['--ring' as string]: r.ink }}
              onClick={() => onRate(k)}
            >
              <span className="rsheet__sym" aria-hidden="true">
                {r.symbol}
              </span>
              <span className="rsheet__label">{i18n._(r.label)}</span>
              <span className="rsheet__detail">{i18n._(r.detail)}</span>
            </button>
          )
        })}
      </div>
      <div className="rsheet__foot">
        <span>
          {kid ? (
            current ? (
              <Trans>
                Note de {kidName} : <b style={{ color: current.ink }}>{currentLabel}</b>
                <br />
                Elle vaut pour ce pot partout.
              </Trans>
            ) : (
              <Trans>La note de {kidName} vaudra pour ce pot partout : menu, stock et fiche.</Trans>
            )
          ) : current ? (
            <Trans>
              Note actuelle : <b style={{ color: current.ink }}>{currentLabel}</b>
              <br />
              Elle vaut pour ce pot partout.
            </Trans>
          ) : (
            <Trans>La note vaudra pour ce pot partout : menu, stock et fiche.</Trans>
          )}
        </span>
        {current && (
          <Button variant="link" size="sm" onClick={() => onRate(null)} disabled={busy}>
            <Trans>Effacer la note</Trans>
          </Button>
        )}
      </div>
    </BottomSheet>
  )
}
