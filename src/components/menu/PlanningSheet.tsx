import { useEffect, useState } from 'react'
import { Link } from '@tanstack/react-router'
import { Trans, useLingui } from '@lingui/react/macro'
import { msg, plural } from '@lingui/core/macro'
import type { MessageDescriptor } from '@lingui/core'
import { Banner, BottomSheet, Button } from '../ui'
import { addDaysIso, weekRangeLabel } from '../../lib/dates'
import { adjustedCount, applyFrom, homeCount, isHome } from '../../lib/planning'
import type { MenuEntry } from './types'
import type { WeekHome, WeekPlanning } from './home'
import { MenuIcon } from './icons'

// Feuille « Planning de la semaine » (31a) : un choix radio par planning de
// l'enfant, l'effet chiffré du choix (seuls aujourd'hui et les jours à venir
// changent), « Modifier les plannings › » et « Passer à « … » ».
export function PlanningSheet({
  open,
  onClose,
  weekStart,
  childName,
  home,
  plannings,
  menuStatus,
  entries,
  fromDay,
  busy,
  onApply,
}: {
  open: boolean
  onClose: () => void
  weekStart: string
  childName: string
  home: WeekHome
  plannings: WeekPlanning[]
  menuStatus: 'none' | 'draft' | 'validated'
  entries: MenuEntry[]
  /** Premier jour modifiable (0 = lundi) : les jours d'avant ne bougent pas. */
  fromDay: number
  busy: boolean
  onApply: (planningId: number) => void
}) {
  const { t, i18n } = useLingui()
  const initial = () =>
    plannings.find((p) => p.id === home.planningId)?.id ?? plannings.find((p) => p.isDefault)?.id ?? plannings[0]?.id
  const [selected, setSelected] = useState<number | undefined>(initial)
  useEffect(() => {
    if (open) setSelected(initial())
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  const range = weekRangeLabel(i18n, weekStart)
  const adjusted = adjustedCount(home.mask, home.planningMask)
  const choice = plannings.find((p) => p.id === selected)

  // Effet du choix : repas qui passent à la maison / hors de la maison
  let toHome = 0
  let toAway = 0
  let potsOut = 0
  const after = choice ? applyFrom(home.mask, choice.homeMask, fromDay) : home.mask
  for (let d = 0; d < 7; d++) {
    for (const slot of ['midi', 'soir'] as const) {
      const was = isHome(home.mask, d, slot)
      const now = isHome(after, d, slot)
      if (was === now) continue
      if (now) toHome++
      else {
        toAway++
        const day = addDaysIso(weekStart, d)
        if (entries.some((e) => e.day === day && e.slot === slot && e.productId)) potsOut++
      }
    }
  }
  const isCurrent = choice?.id === home.planningId
  const unchanged = !choice || (isCurrent && after === home.mask)
  const name = choice?.name ?? ''

  // Messages littéraux (Lingui ne lit pas les pluriels construits)
  const tr = (d: MessageDescriptor) => i18n._(d)
  const sentences: string[] = []
  if (toHome > 0) {
    sentences.push(
      tr(msg({ message: plural(toHome, { one: '# repas passe à la maison.', other: '# repas passent à la maison.' }) })),
    )
    if (menuStatus === 'validated') {
      sentences.push(
        tr(
          msg({
            message: plural(toHome, {
              one: 'Un pot sera choisi et retiré du stock.',
              other: '# pots seront choisis et retirés du stock.',
            }),
          }),
        ),
      )
    } else if (menuStatus === 'draft') {
      sentences.push(
        tr(msg({ message: plural(toHome, { one: 'Un pot sera ajouté au menu.', other: '# pots seront ajoutés au menu.' }) })),
      )
    }
  }
  if (toAway > 0) {
    sentences.push(
      tr(
        msg({
          message: plural(toAway, {
            one: '# repas passe hors de la maison.',
            other: '# repas passent hors de la maison.',
          }),
        }),
      ),
    )
    if (potsOut > 0 && menuStatus === 'validated') {
      sentences.push(
        tr(msg({ message: plural(potsOut, { one: 'Un pot sera remis en stock.', other: '# pots seront remis en stock.' }) })),
      )
    } else if (potsOut > 0 && menuStatus === 'draft') {
      sentences.push(
        tr(msg({ message: plural(potsOut, { one: 'Un pot sera retiré du menu.', other: '# pots seront retirés du menu.' }) })),
      )
    }
  }
  if (sentences.length === 0 && !unchanged) sentences.push(t`Aucun repas ne change.`)
  // Semaine commencée : les jours passés ne bougent pas
  const started = fromDay > 0

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      eyebrow={t`${range} · ${childName}`}
      title={t`Planning de la semaine`}
      inlineDesktop
      footer={
        <Button
          size="xl"
          block
          onClick={() => choice && onApply(choice.id)}
          disabled={unchanged}
          loading={busy}
          loadingLabel={t`Changement…`}
        >
          {isCurrent ? <Trans>Rétablir « {name} »</Trans> : <Trans>Passer à « {name} »</Trans>}
        </Button>
      }
    >
      <div className="plan-opts" role="radiogroup" aria-label={t`Planning de la semaine`}>
        {plannings.map((p) => {
          const count = homeCount(p.homeMask)
          const current = p.id === home.planningId
          const countText = tr(
            msg({ message: plural(count, { one: '# repas à la maison sur 14', other: '# repas à la maison sur 14' }) }),
          )
          const currentText = !current
            ? ''
            : adjusted > 0
              ? tr(
                  msg({
                    message: plural(adjusted, { one: 'en cours, avec # ajustement', other: 'en cours, avec # ajustements' }),
                  }),
                )
              : t`en cours`
          const planName = p.name
          return (
            <label key={p.id} className={`plan-opt${p.id === selected ? ' is-on' : ''}`}>
              <input
                type="radio"
                name="planning-semaine"
                className="set-radio__input"
                checked={p.id === selected}
                onChange={() => setSelected(p.id)}
              />
              <span className="set-radio" aria-hidden="true" />
              <span className="plan-opt__text">
                <span className="plan-opt__title">
                  {planName}
                  {p.isDefault && (
                    <span className="plan-opt__default">
                      <Trans>Par défaut</Trans>
                    </span>
                  )}
                </span>
                <span className="plan-opt__sub">{currentText ? `${countText} · ${currentText}` : countText}</span>
              </span>
            </label>
          )
        })}
      </div>
      {!unchanged && sentences.length > 0 && (
        <Banner kind="info" lead={started ? t`Seuls aujourd'hui et les jours à venir changent.` : undefined}>
          {sentences.join(' ')}
        </Banner>
      )}
      <div className="set-list">
        <Link to="/plannings" className="lrow">
          <span className="lrow__box">
            <MenuIcon name="gear" size={20} />
          </span>
          <span className="lrow__title">
            <Trans>Modifier les plannings</Trans>
          </span>
          <span className="plan-chev">
            <MenuIcon name="right" />
          </span>
        </Link>
      </div>
    </BottomSheet>
  )
}
