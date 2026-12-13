import { useEffect, useId, useState } from 'react'
import type { ReactNode } from 'react'
import { Trans, useLingui } from '@lingui/react/macro'
import { msg } from '@lingui/core/macro'
import type { I18n, MessageDescriptor } from '@lingui/core'
import { Banner, BottomSheet, Button, FieldLabel, Thumb } from '../ui'
import { dayLabel, dayName } from '../../lib/dates'
import type { SkipReason } from '../../db/schema'
import type { MenuEntry } from './types'
import { MenuIcon } from './icons'

/** Longueur maximale de la note (le serveur coupe aussi à 200). */
export const SKIP_NOTE_MAX = 200

const SKIP_LABELS: Record<SkipReason, MessageDescriptor> = {
  repas_saute: msg`Repas sauté`,
  autre_chose: msg`Autre chose donné`,
}

/** Motif d'un repas « Pas servi » : « Repas sauté », « Autre chose donné ». */
export function skipReasonLabel(i18n: I18n, reason: SkipReason): string {
  return i18n._(SKIP_LABELS[reason])
}

// Garde le dernier repas pendant l'animation de fermeture de la feuille
function useShown(entry: MenuEntry | null): MenuEntry | null {
  const [shown, setShown] = useState<MenuEntry | null>(entry)
  useEffect(() => {
    if (entry) setShown(entry)
  }, [entry])
  return entry ?? shown
}

// Feuille « Pas servi » (32b) : motif (radio), note facultative, effet sur le
// stock. Rouverte depuis une case déjà non servie (« Modifier le motif ou la
// note »), elle est préremplie et ne touche plus au stock.
export function NotServedSheet({
  entry,
  validated,
  childName,
  busy,
  onSubmit,
  onClose,
}: {
  entry: MenuEntry | null
  validated: boolean
  childName: string
  busy: boolean
  onSubmit: (reason: SkipReason, note: string) => void
  onClose: () => void
}) {
  const { t, i18n } = useLingui()
  const e = useShown(entry)
  const [reason, setReason] = useState<SkipReason | null>(null)
  const [note, setNote] = useState('')
  // Déjà « Pas servi » à l'ouverture : seuls le motif et la note changent
  // (fixé à l'ouverture pour que la feuille ne change pas pendant l'envoi)
  const [editing, setEditing] = useState(false)
  const noteId = useId()
  const radioName = useId()

  useEffect(() => {
    if (!entry) return
    setReason(entry.skipReason)
    setNote(entry.skipNote ?? '')
    setEditing(!!entry.skipReason)
  }, [entry?.id])

  if (!e) return null
  const dayText = dayLabel(i18n, e.day)
  const eyebrow = e.slot === 'midi' ? t`${dayText} · midi` : t`${dayText} · soir`
  const productName = e.productName ?? ''

  const option = (value: SkipReason, sub: ReactNode) => (
    <label key={value} className={`plan-opt${reason === value ? ' is-on' : ''}`}>
      <input
        type="radio"
        name={radioName}
        className="set-radio__input"
        checked={reason === value}
        onChange={() => setReason(value)}
      />
      <span className="set-radio" aria-hidden="true" />
      <span className="plan-opt__text">
        <span className="plan-opt__title">{value === 'repas_saute' ? <Trans>Repas sauté</Trans> : <Trans>Autre chose donné</Trans>}</span>
        <span className="plan-opt__sub">{sub}</span>
      </span>
    </label>
  )

  return (
    <BottomSheet
      open={!!entry}
      onClose={onClose}
      eyebrow={eyebrow}
      title={t`Pas servi`}
      media={<Thumb src={e.productImage} alt={productName} size={52} />}
      inlineDesktop
      footer={
        <Button
          size="xl"
          block
          onClick={() => reason && onSubmit(reason, note.trim())}
          disabled={!reason}
          loading={busy}
          loadingLabel={t`Enregistrement…`}
        >
          {validated && !editing ? <Trans>Valider · remettre le pot en stock</Trans> : <Trans>Valider</Trans>}
        </Button>
      }
    >
      <div className="plan-opts" role="radiogroup" aria-labelledby={`${radioName}-q`}>
        <h3 id={`${radioName}-q`} className="meal-label ns-question">
          <Trans>Que s'est-il passé ?</Trans>
        </h3>
        {option(
          'repas_saute',
          childName ? <Trans>{childName} n'a rien mangé à ce repas.</Trans> : <Trans>Rien mangé à ce repas.</Trans>,
        )}
        {option('autre_chose', <Trans>Fait maison, repas dehors, autre pot…</Trans>)}
      </div>
      <div className="field">
        <FieldLabel htmlFor={noteId}>
          <Trans>
            Note <span className="ns-opt">· facultatif</span>
          </Trans>
        </FieldLabel>
        <textarea
          id={noteId}
          className="input ns-note"
          value={note}
          maxLength={SKIP_NOTE_MAX}
          rows={3}
          placeholder={t`Ex. purée maison, resto avec mamie…`}
          onChange={(ev) => setNote(ev.target.value)}
        />
      </div>
      {!editing && validated && (
        <Banner kind="succes" lead={t`Le pot revient dans le stock`}>
          <Trans>(menu validé). Il ne demandera pas « Il a aimé ? ».</Trans>
        </Banner>
      )}
      {!editing && !validated && (
        <Banner kind="info" lead={t`Le stock ne bouge pas`}>
          <Trans>(menu non validé). Il ne demandera pas « Il a aimé ? ».</Trans>
        </Banner>
      )}
    </BottomSheet>
  )
}

// Feuille d'une case non servie (32d) : motif, note, rappel du stock,
// « Modifier le motif ou la note » et « Finalement servi ». Pas de
// « Remplacer par… » : il faut d'abord dire que le repas a été servi.
export function SkippedSheet({
  entry,
  validated,
  busy,
  onEdit,
  onServed,
  onClose,
}: {
  entry: MenuEntry | null
  validated: boolean
  busy: boolean
  /** Absente en lecture seule (semaine passée). */
  onEdit?: () => void
  onServed?: () => void
  onClose: () => void
}) {
  const { t, i18n } = useLingui()
  // Dernière case non servie affichée : la feuille ne change pas pendant
  // « Finalement servi » ni pendant l'animation de fermeture.
  const e = useShown(entry?.skipReason ? entry : null)
  if (!e || !e.skipReason) return null
  const dayText = dayLabel(i18n, e.day)
  const eyebrow = e.slot === 'midi' ? t`${dayText} · midi` : t`${dayText} · soir`
  const productName = e.productName ?? ''
  const note = e.skipNote
  const day = dayName(i18n, e.day)

  return (
    <BottomSheet
      open={!!entry}
      onClose={onClose}
      eyebrow={eyebrow}
      title={productName}
      media={<Thumb src={e.productImage} alt="" size={52} dimmed />}
      inlineDesktop
      footer={
        onServed ? (
          <Button
            size="xl"
            block
            onClick={onServed}
            loading={busy}
            loadingLabel={t`Enregistrement…`}
            sub={validated ? <Trans>le pot est de nouveau retiré du stock</Trans> : undefined}
          >
            <Trans>Finalement servi</Trans>
          </Button>
        ) : undefined
      }
    >
      <div className="ns-card">
        <div className="ns-card__top">
          <NotServedBadge />
          <b className="ns-card__reason">{skipReasonLabel(i18n, e.skipReason)}</b>
        </div>
        {note && <p className="ns-card__note">{t`Note : « ${note} »`}</p>}
        {validated && (
          <p className="ns-card__stock">
            {e.slot === 'midi' ? <Trans>Pot remis en stock {day} midi.</Trans> : <Trans>Pot remis en stock {day} soir.</Trans>}
          </p>
        )}
      </div>
      {onEdit && (
        <div className="set-list">
          <button type="button" className="lrow" onClick={onEdit} disabled={busy}>
            <span className="ns-edit__icon">
              <MenuIcon name="pencil" size={20} />
            </span>
            <span className="lrow__title">
              <Trans>Modifier le motif ou la note</Trans>
            </span>
            <span className="plan-chev">
              <MenuIcon name="right" />
            </span>
          </button>
        </div>
      )}
    </BottomSheet>
  )
}

/** Pastille neutre « ⊘ Pas servi ». */
export function NotServedBadge() {
  return (
    <span className="ns-badge">
      <MenuIcon name="ban" size={16} />
      <Trans>Pas servi</Trans>
    </span>
  )
}
