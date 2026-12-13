import { useEffect, useState } from 'react'
import { msg, plural } from '@lingui/core/macro'
import { Trans, useLingui } from '@lingui/react/macro'
import { Banner, BottomSheet, Button, Stepper } from '../ui'
import { ageInMonths, ageLabel, useChildrenLocal } from '../../lib/child'
import type { ChildInfo } from '../../lib/child'
import { useProfile } from '../../lib/useProfile'
import { isoLocal, joinList } from '../../lib/dates'

// Âge recommandé d'un pot (#34) : sélecteur « Dès N mois », situation de
// chaque enfant et feuille « À partir de quel âge ? » (maquettes 34a à 34c,
// 35a). Les dates de naissance restent sur le téléphone : l'âge des enfants
// est calculé ici, jamais envoyé.

export const AGE_CHIPS = [4, 6, 8, 10, 12, 15, 18, 24] as const
export const AGE_MIN = 1
export const AGE_MAX = 48

export type KidAge = { child: ChildInfo; months: number | null }
/** trop jeune · adapté · âge inconnu sur ce téléphone */
export type AgeFit = 'young' | 'ok' | 'unknown'

/** Les enfants et leur âge en mois (null : date de naissance absente de ce téléphone). */
export function useKidAges(): KidAge[] {
  const { children } = useProfile()
  const local = useChildrenLocal()
  const today = isoLocal(new Date())
  return children.map((child) => {
    const birth = local[child.id]?.birthDate
    return { child, months: birth ? ageInMonths(birth, today) : null }
  })
}

export function ageFit(minAge: number, months: number | null): AgeFit {
  if (months == null) return 'unknown'
  return months < minAge ? 'young' : 'ok'
}

/** « Dès 12 mois » */
export function useFromAgeLabel() {
  const { i18n } = useLingui()
  return (months: number) => i18n._(msg({ message: plural(months, { one: 'Dès # mois', other: 'Dès # mois' }) }))
}

// Sélecteur (bouton) : « Dès 12 mois ⌄ » ou « Âge inconnu ⌄ » en pointillés.
export function AgeBox({
  value,
  modified = false,
  onClick,
}: {
  value: number | null
  modified?: boolean
  onClick: () => void
}) {
  const { t } = useLingui()
  const fromAge = useFromAgeLabel()
  return (
    <button
      type="button"
      className={`agebox${value == null ? ' is-unknown' : ''}${modified ? ' is-modified' : ''}`}
      onClick={onClick}
      aria-haspopup="dialog"
    >
      <span className="agebox__value">{value == null ? t`Âge inconnu` : fromAge(value)}</span>
      <span className="agebox__chev" aria-hidden="true">
        ⌄
      </span>
    </button>
  )
}

// Bandeau d'effet par enfant : « Dès 8 mois : adapté à Lou (9 mois) et à Sacha (2 ans). »
export function AgeEffect({ value, kids }: { value: number; kids: KidAge[] }) {
  const { t, i18n } = useLingui()
  const fromAge = useFromAgeLabel()
  if (kids.length === 0) return null
  const named = (k: KidAge) => {
    const name = k.child.name
    const age = ageLabel(i18n, k.months ?? 0)
    return t`${name} (${age})`
  }
  const ok = kids.filter((k) => ageFit(value, k.months) === 'ok')
  const young = kids.filter((k) => ageFit(value, k.months) === 'young')
  const unknown = kids.filter((k) => ageFit(value, k.months) === 'unknown')
  const okList = joinList(
    i18n,
    ok.map((k) => {
      const who = named(k)
      return t`à ${who}`
    }),
  )
  const youngList = joinList(i18n, young.map(named))
  const unknownList = joinList(
    i18n,
    unknown.map((k) => k.child.name),
  )
  const unknownCount = unknown.length
  // Phrases entières ; aucune ne commence par un prénom, pour pouvoir passer
  // la première en minuscule derrière « Dès N mois : ».
  const parts = [
    ok.length > 0 && t`Adapté ${okList}.`,
    young.length > 0 && t`Trop grand pour ${youngList}, pas tiré au sort sauf si tu l'autorises.`,
    unknownCount > 0 &&
      i18n._(
        msg({
          message: plural(unknownCount, {
            one: `Âge inconnu sur ce téléphone pour ${unknownList}, proposé quand même.`,
            other: `Âges inconnus sur ce téléphone pour ${unknownList}, proposé quand même.`,
          }),
        }),
      ),
  ].filter(Boolean) as string[]
  const text = parts.join(' ').replace(/^./, (c) => c.toLocaleLowerCase(i18n.locale))
  const kind = young.length > 0 ? 'alerte' : ok.length > 0 ? 'succes' : 'info'
  const lead = `${fromAge(value)} :`
  return (
    <Banner kind={kind} lead={lead}>
      {text}
    </Banner>
  )
}

// Feuille « À partir de quel âge ? » : puces, compteur « Autre âge », effet,
// « Je ne sais pas » et « Valider · dès N mois ».
export function AgeSheet({
  open,
  productName,
  value,
  onClose,
  onValidate,
}: {
  open: boolean
  productName?: string
  value: number | null
  onClose: () => void
  onValidate: (months: number | null) => void
}) {
  const { t, i18n } = useLingui()
  const kids = useKidAges()
  const [age, setAge] = useState<number | null>(value)
  // À chaque ouverture, on repart de la valeur du formulaire
  useEffect(() => {
    if (open) setAge(value)
  }, [open, value])

  const validateLabel =
    age == null
      ? t`Choisis un âge`
      : i18n._(msg({ message: plural(age, { one: 'Valider · dès # mois', other: 'Valider · dès # mois' }) }))
  const monthUnit = (v: number) => i18n._(msg({ message: plural(v, { one: 'mois', other: 'mois' }) }))

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      eyebrow={productName}
      title={t`À partir de quel âge ?`}
      footer={
        <Button
          size="xl"
          block
          disabled={age == null}
          onClick={() => {
            onValidate(age)
            onClose()
          }}
        >
          {validateLabel}
        </Button>
      }
    >
      <div className="agesheet">
        <p className="agesheet__help">
          <Trans>Recopie l'âge de l'étiquette : « dès 8 mois », « 8 m+ »…</Trans>
        </p>
        <div className="agechips" role="radiogroup" aria-label={t`Âge recommandé`}>
          {AGE_CHIPS.map((n) => (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={age === n}
              className={`agechips__chip${age === n ? ' is-on' : ''}`}
              onClick={() => setAge(n)}
            >
              <span className="agechips__num">{n}</span>
              <span className="agechips__unit">{monthUnit(n)}</span>
            </button>
          ))}
        </div>
        <div className="agesheet__other">
          <span className="field__label">
            <Trans>Autre âge</Trans>
          </span>
          <Stepper
            size="xl"
            value={age ?? 8}
            onChange={setAge}
            min={AGE_MIN}
            max={AGE_MAX}
            unit={monthUnit}
            label={t`Autre âge, en mois`}
          />
        </div>
        {age != null && <AgeEffect value={age} kids={kids} />}
        <Button
          variant="link"
          className="agesheet__unknown"
          onClick={() => {
            onValidate(null)
            onClose()
          }}
        >
          <Trans>Je ne sais pas (âge inconnu)</Trans>
        </Button>
      </div>
    </BottomSheet>
  )
}
