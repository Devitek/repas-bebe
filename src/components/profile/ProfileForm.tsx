import { useId, useState } from 'react'
import type { ReactNode } from 'react'
import { Trans, useLingui } from '@lingui/react/macro'
import { FieldLabel, TextField } from '../ui'
import { ChildAvatar } from '../ChildAvatar'
import { ageInMonths, ageLabel } from '../../lib/child'
import { AvatarSheet } from './AvatarSheet'
import { ProfileIcon } from './icons'
import { isFutureDate } from './draft'
import type { ProfileDraft } from './draft'

export type ProfileModified = Partial<Record<'name' | 'avatar' | 'photo' | 'birthDate', boolean>>

// Formulaire commun à la création (21a) et à la modification (21b) :
// avatar ou photo, prénom, date de naissance (gardée sur ce téléphone).
export function ProfileForm({
  mode,
  childId,
  draft,
  onChange,
  today,
  showNameError,
  onNameBlur,
  modified = {},
  aside,
  children,
}: {
  mode: 'new' | 'edit'
  /** 0 à la création (pas encore d'id). */
  childId: number
  draft: ProfileDraft
  onChange: (patch: Partial<ProfileDraft>) => void
  /** AAAA-MM-JJ, '' tant que la page n'est pas montée côté navigateur. */
  today: string
  showNameError: boolean
  onNameBlur?: () => void
  modified?: ProfileModified
  /** Sur ordinateur : sous l'avatar (colonne de gauche). */
  aside?: ReactNode
  /** Après les champs (bandeaux, zone de danger, boutons…). */
  children?: ReactNode
}) {
  const { t, i18n } = useLingui()
  const [sheet, setSheet] = useState(false)
  const dateId = useId()
  const name = draft.name.trim()
  const future = isFutureDate(draft.birthDate, today)
  const age = draft.birthDate && today && !future ? ageLabel(i18n, ageInMonths(draft.birthDate, today)) : null
  const hasPhoto = draft.photo !== null
  const changeLabel = hasPhoto ? t`Changer la photo` : t`Changer d'avatar`

  return (
    <div className="pform">
      <div className="pform__aside">
        <div className="pv-head">
          <button
            type="button"
            className={`pv${modified.avatar || modified.photo ? ' is-modified' : ''}`}
            onClick={() => setSheet(true)}
            aria-label={changeLabel}
          >
            <ChildAvatar child={{ id: childId, name: name || t`Nouvel enfant`, avatar: draft.avatar }} size={120} shape="square" photo={draft.photo} />
            <span className="pv__badge" aria-hidden="true">
              <ProfileIcon name={hasPhoto ? 'camera' : 'pencil'} />
            </span>
          </button>
          <button type="button" className="btn btn--link btn--sm pv-head__change" onClick={() => setSheet(true)}>
            {changeLabel}
          </button>
          {mode === 'edit' && hasPhoto && (
            <span className="local-chip">
              <ProfileIcon name="phone" size={13} />
              <Trans>photo sur ce téléphone</Trans>
            </span>
          )}
        </div>
        {aside}
      </div>

      <div className="pform__fields">
        <TextField
          big
          label={t`Prénom`}
          value={draft.name}
          placeholder={t`Ex. Noé`}
          maxLength={40}
          autoComplete="off"
          autoCapitalize="words"
          autoFocus={mode === 'new'}
          modified={modified.name}
          error={showNameError && !name ? t`Indique un prénom (ou un surnom).` : undefined}
          onBlur={onNameBlur}
          onChange={(e) => onChange({ name: e.target.value })}
        />

        <div className="field">
          <FieldLabel htmlFor={dateId} modified={modified.birthDate}>
            <Trans>Date de naissance</Trans>
            {mode === 'new' && (
              <span className="field__opt">
                {' '}
                <Trans>· facultatif</Trans>
              </span>
            )}
          </FieldLabel>
          <input
            id={dateId}
            type="date"
            className={`input pform__date${modified.birthDate ? ' is-modified' : ''}${future ? ' is-error' : ''}`}
            value={draft.birthDate}
            max={today || undefined}
            aria-invalid={future || undefined}
            aria-describedby={future ? `${dateId}-err` : `${dateId}-note`}
            onChange={(e) => onChange({ birthDate: e.target.value })}
          />
          {future && (
            <span id={`${dateId}-err`} className="field__error">
              <Trans>Cette date est dans le futur. Vérifie l'année ?</Trans>
            </span>
          )}
          {age && (
            <span className="age-out">
              <ProfileIcon name="cake" size={16} />
              {t`${age} aujourd'hui`}
            </span>
          )}
          <p id={`${dateId}-note`} className="local-note">
            <ProfileIcon name="lock" size={16} />
            <span>
              <Trans>Reste sur ce téléphone, jamais envoyée. Elle sert à proposer des pots adaptés à son âge.</Trans>
            </span>
          </p>
        </div>

        {children}
      </div>

      <AvatarSheet
        open={sheet}
        eyebrow={name ? t`Profil de ${name}` : t`Nouvel enfant`}
        avatar={draft.avatar}
        photo={draft.photo}
        onClose={() => setSheet(false)}
        onChoose={(choice) => {
          onChange(choice)
          setSheet(false)
        }}
      />
    </div>
  )
}
