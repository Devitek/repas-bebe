import { useEffect, useState } from 'react'
import { Trans, useLingui } from '@lingui/react/macro'
import { Banner, BottomSheet, Button } from '../ui'
import { dayLabel } from '../../lib/dates'
import type { Slot } from '../../lib/planning'
import { MenuIcon } from './icons'

export type AwayCell = {
  day: string
  slot: Slot
  /** Exclu cette semaine alors que le planning le met à la maison. */
  adjusted: boolean
  /** Aujourd'hui ou à venir : on peut le réintégrer. */
  editable: boolean
}

// Feuille « Pas à la maison » (31b) : la cause, l'effet sur le stock et
// « Réintégrer ce repas » (aujourd'hui et les jours à venir seulement).
export function AwaySheet({
  cell,
  planningName,
  childName,
  menuStatus,
  busy,
  onReintegrate,
  onClose,
}: {
  cell: AwayCell | null
  planningName: string | null
  childName: string
  menuStatus: 'none' | 'draft' | 'validated'
  busy: boolean
  onReintegrate: () => void
  onClose: () => void
}) {
  const { t, i18n } = useLingui()
  // La feuille garde le dernier repas pendant l'animation de fermeture
  const [shown, setShown] = useState<AwayCell | null>(cell)
  useEffect(() => {
    if (cell) setShown(cell)
  }, [cell])
  const c = cell ?? shown
  if (!c) return null
  const dayText = dayLabel(i18n, c.day)
  const midi = c.slot === 'midi'

  const cause = c.adjusted ? (
    midi ? (
      <Trans>Exclu cette semaine : {childName} ne mange pas à la maison ce midi-là.</Trans>
    ) : (
      <Trans>Exclu cette semaine : {childName} ne mange pas à la maison ce soir-là.</Trans>
    )
  ) : planningName ? (
    midi ? (
      <Trans>
        D'après le planning « {planningName} », {childName} ne mange pas à la maison ce midi-là.
      </Trans>
    ) : (
      <Trans>
        D'après le planning « {planningName} », {childName} ne mange pas à la maison ce soir-là.
      </Trans>
    )
  ) : midi ? (
    <Trans>D'après le planning de la semaine, {childName} ne mange pas à la maison ce midi-là.</Trans>
  ) : (
    <Trans>D'après le planning de la semaine, {childName} ne mange pas à la maison ce soir-là.</Trans>
  )

  return (
    <BottomSheet
      open={!!cell}
      onClose={onClose}
      eyebrow={midi ? t`${dayText} · midi` : t`${dayText} · soir`}
      title={t`Pas à la maison`}
      media={
        <span className="away-media">
          <MenuIcon name="away" size={24} />
        </span>
      }
      inlineDesktop
      footer={
        c.editable ? (
          <Button
            size="xl"
            block
            icon={<MenuIcon name="undo" size={20} />}
            onClick={onReintegrate}
            loading={busy}
            loadingLabel={t`Réintégration…`}
          >
            <Trans>Réintégrer ce repas</Trans>
          </Button>
        ) : undefined
      }
    >
      <p className="away-sheet__cause">{cause}</p>
      {c.editable && menuStatus === 'validated' && (
        <Banner kind="info" lead={t`Menu validé :`}>
          <Trans>
            en réintégrant ce repas, un pot adapté à {childName} est choisi et retiré du stock. Tu pourras le
            remplacer.
          </Trans>
        </Banner>
      )}
      {c.editable && menuStatus === 'draft' && (
        <Banner kind="info">
          <Trans>En réintégrant ce repas, un pot adapté à {childName} est ajouté au menu. Tu pourras le remplacer.</Trans>
        </Banner>
      )}
      {!c.editable && (
        <p className="away-sheet__past">
          <Trans>Ce repas est passé : il ne peut plus être changé.</Trans>
        </p>
      )}
    </BottomSheet>
  )
}
