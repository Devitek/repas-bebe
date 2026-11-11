import { useEffect, useState } from 'react'
import { BottomSheet, Button, Thumb } from '../ui'
import type { Rating } from '../../db/schema'
import { RATING, RATING_ORDER } from '../../lib/ratings'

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
  // garde le dernier pot affiché pendant l'animation de fermeture
  const [shown, setShown] = useState(target)
  useEffect(() => {
    if (target) setShown(target)
  }, [target])
  const t = target ?? shown
  if (!t) return null
  const current = t.rating ? RATING[t.rating] : null

  return (
    <BottomSheet
      open={!!target}
      onClose={onClose}
      eyebrow="Note du pot"
      title="Il a aimé ?"
      subtitle={[t.name, t.brand].filter(Boolean).join(' · ')}
      media={<Thumb src={t.imageUrl} alt={t.name} size={52} />}
    >
      <div className="rsheet" role="radiogroup" aria-label={`Note de ${t.name}`}>
        {RATING_ORDER.map((k) => {
          const r = RATING[k]
          const on = t.rating === k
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
              <span className="rsheet__label">{r.label}</span>
              <span className="rsheet__detail">{r.detail}</span>
            </button>
          )
        })}
      </div>
      <div className="rsheet__foot">
        <span>
          {current ? (
            <>
              Note actuelle : <b style={{ color: current.ink }}>{current.label}</b>
              <br />
              Elle vaut pour ce pot partout.
            </>
          ) : (
            'La note vaudra pour ce pot partout : menu, stock et fiche.'
          )}
        </span>
        {current && (
          <Button variant="link" size="sm" onClick={() => onRate(null)} disabled={busy}>
            Effacer la note
          </Button>
        )}
      </div>
    </BottomSheet>
  )
}
