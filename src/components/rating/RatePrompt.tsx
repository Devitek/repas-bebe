import { useEffect, useState } from 'react'
import { Trans, useLingui } from '@lingui/react/macro'
import { Thumb } from '../ui'
import { RatingChoices, useRatingChild } from './Rating'
import type { MenuEntry } from '../menu/types'
import type { Rating } from '../../db/schema'
import { isoLocal } from '../../lib/dates'

// Heures après lesquelles on demande l'avis : 13 h (midi), 19 h 30 (soir).
const ASK_AFTER: Record<'midi' | 'soir', number> = { midi: 13 * 60, soir: 19 * 60 + 30 }

// Pot du repas qui vient d'être servi, s'il n'a jamais été noté.
// Calculé dans le navigateur (heure du téléphone), revu chaque minute.
export function useRatePrompt(entries: MenuEntry[]): MenuEntry | null {
  const [now, setNow] = useState<Date | null>(null)
  useEffect(() => {
    setNow(new Date())
    const t = setInterval(() => setNow(new Date()), 60_000)
    return () => clearInterval(t)
  }, [])
  if (!now) return null
  const today = isoLocal(now)
  const minutes = now.getHours() * 60 + now.getMinutes()
  const due = (['soir', 'midi'] as const)
    .filter((slot) => minutes >= ASK_AFTER[slot])
    .map((slot) => entries.find((e) => e.day === today && e.slot === slot))
    .find((e) => e?.productId && !e.productRating)
  return due ?? null
}

// Carte « Il a aimé ? » en haut du menu ; disparaît une fois le pot noté.
export function RatePrompt({
  entry,
  busy,
  onRate,
}: {
  entry: MenuEntry
  busy: boolean
  onRate: (rating: Rating) => void
}) {
  const { t } = useLingui()
  const productName = entry.productName
  // plusieurs enfants : la note est celle de l'enfant courant, on le nomme
  const kid = useRatingChild()
  const kidName = kid?.name ?? ''
  return (
    <section className="rprompt" aria-label={kid ? t`${kidName} a aimé ?` : t`Il a aimé ?`}>
      <div className="rprompt__head">
        <Thumb src={entry.productImage} alt={entry.productName!} size={52} />
        <div className="rprompt__titles">
          <span className="rprompt__eyebrow">
            {kid ? <Trans>Nouveau pot · {kidName} a aimé ?</Trans> : <Trans>Nouveau pot · il a aimé ?</Trans>}
          </span>
          <span className="rprompt__name">{entry.productName}</span>
          {entry.productBrand && <span className="rprompt__brand">{entry.productBrand}</span>}
        </div>
      </div>
      <RatingChoices value={null} onChange={onRate} disabled={busy} label={kid ? t`Note de ${kidName} pour ${productName}` : t`Note de ${productName}`} />
      <p className="rprompt__note">
        {entry.slot === 'midi' ? (
          <Trans>Servi ce midi, pas encore noté. Tu pourras changer d'avis.</Trans>
        ) : (
          <Trans>Servi ce soir, pas encore noté. Tu pourras changer d'avis.</Trans>
        )}
      </p>
    </section>
  )
}
