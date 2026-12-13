import { Fragment, useMemo } from 'react'
import type { ReactNode } from 'react'
import { Trans, useLingui } from '@lingui/react/macro'
import { ALL_HOME_MASK, homeCount, isHome, setHome } from '../../lib/planning'
import type { Slot } from '../../lib/planning'

// Grille éditable des 14 repas d'une semaine (24b, 24c) : jours en lignes,
// Midi / Soir en colonnes, comme le menu. Toucher une case la bascule,
// toucher l'en-tête « Midi » / « Soir » bascule la colonne, toucher un jour
// bascule sa ligne. Réutilisable (planning nommé, semaine du menu).

const DAYS = [0, 1, 2, 3, 4, 5, 6] as const
const SLOTS: Slot[] = ['midi', 'soir']

// ---------- Pictogrammes (tracés des maquettes du brief n° 2) ----------
const PATHS = {
  home: (
    <>
      <path d="M4 11l8-7 8 7" />
      <path d="M6 10v9h12v-9" />
    </>
  ),
  away: (
    <>
      <path d="M4 11l8-7 8 7" />
      <path d="M6 10v9h12v-9" />
      <path d="M3 3l18 18" />
    </>
  ),
  sun: (
    <>
      <circle cx="12" cy="12" r="3.5" />
      <path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6L7 7M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4" />
    </>
  ),
  moon: <path d="M19 14.5A7.5 7.5 0 019.5 5a7.5 7.5 0 109.5 9.5z" />,
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  right: <path d="M10 7l5 5-5 5" />,
  plus: <path d="M12 5v14M5 12h14" />,
  trash: <path d="M5 7h14M10 7V5h4v2M7 7l1 13h8l1-13" />,
}
export type PlanIconName = keyof typeof PATHS

export function PlanIcon({ name, size = 16 }: { name: PlanIconName; size?: number }) {
  return (
    <svg className="plan-ico" viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" focusable="false">
      {PATHS[name]}
    </svg>
  )
}

// ---------- Bascules ----------
/** Toute la colonne : à la maison si une case ne l'est pas, sinon dehors. */
export function toggleColumn(mask: number, slot: Slot): number {
  const allHome = DAYS.every((d) => isHome(mask, d, slot))
  return DAYS.reduce((m, d) => setHome(m, d, slot, !allHome), mask)
}

/** Toute la ligne d'un jour (midi et soir), même règle. */
export function toggleRow(mask: number, day: number): number {
  const allHome = SLOTS.every((s) => isHome(mask, day, s))
  return SLOTS.reduce((m, s) => setHome(m, day, s, !allHome), mask)
}

/** Noms des jours (lundi = 0) dans la langue de l'interface : « Lun. » et « lundi ». */
export function useDayNames(): { short: string[]; long: string[] } {
  const { i18n } = useLingui()
  const locale = i18n.locale
  return useMemo(() => {
    const short = new Intl.DateTimeFormat(locale, { weekday: 'short', timeZone: 'UTC' })
    const long = new Intl.DateTimeFormat(locale, { weekday: 'long', timeZone: 'UTC' })
    // Le 1er janvier 2024 est un lundi
    const dates = DAYS.map((d) => new Date(Date.UTC(2024, 0, 1 + d)))
    const cap = (s: string) => s.charAt(0).toLocaleUpperCase(locale) + s.slice(1)
    return { short: dates.map((d) => cap(short.format(d))), long: dates.map((d) => long.format(d)) }
  }, [locale])
}

export function PlanningGrid({
  mask,
  onChange,
  disabled = false,
}: {
  mask: number
  onChange: (mask: number) => void
  disabled?: boolean
}) {
  const { t } = useLingui()
  const days = useDayNames()
  const set = (next: number) => onChange(next & ALL_HOME_MASK)

  const head = (slot: Slot, icon: PlanIconName, label: ReactNode, aria: string) => (
    <button
      type="button"
      className="pgrid__head"
      disabled={disabled}
      aria-label={aria}
      onClick={() => set(toggleColumn(mask, slot))}
    >
      <PlanIcon name={icon} size={14} />
      {label}
    </button>
  )

  return (
    <div className="pgrid" role="group" aria-label={t`Repas à la maison`}>
      <span aria-hidden="true" />
      {head('midi', 'sun', <Trans>Midi</Trans>, t`Basculer tous les midis`)}
      {head('soir', 'moon', <Trans>Soir</Trans>, t`Basculer tous les soirs`)}
      {DAYS.map((d) => {
        const dayLong = days.long[d]
        return (
          <Fragment key={d}>
            <button
              type="button"
              className="pgrid__day"
              disabled={disabled}
              aria-label={t`Basculer ${dayLong}`}
              onClick={() => set(toggleRow(mask, d))}
            >
              {days.short[d]}
            </button>
            {SLOTS.map((slot) => {
              const home = isHome(mask, d, slot)
              return (
                <button
                  key={slot}
                  type="button"
                  className={`pc ${home ? 'pc--home' : 'pc--out'}`}
                  disabled={disabled}
                  onClick={() => set(setHome(mask, d, slot, !home))}
                >
                  <span className="sr-only">{slot === 'midi' ? t`${dayLong} midi :` : t`${dayLong} soir :`} </span>
                  <PlanIcon name={home ? 'home' : 'away'} />
                  <span>{home ? <Trans>À la maison</Trans> : <Trans>Pas à la maison</Trans>}</span>
                </button>
              )
            })}
          </Fragment>
        )
      })}
    </div>
  )
}

/** Raccourcis de la grille : puces « Tout à la maison », « Midis lun. – ven. dehors », « Tous les soirs ». */
export function PlanningShortcuts({
  mask,
  onChange,
  disabled = false,
}: {
  mask: number
  onChange: (mask: number) => void
  disabled?: boolean
}) {
  const weekdayLunchesOut = [0, 1, 2, 3, 4].reduce((m, d) => setHome(m, d, 'midi', false), mask)
  const allEvenings = DAYS.reduce((m, d) => setHome(m, d, 'soir', true), mask)
  const chip = (icon: PlanIconName, label: ReactNode, next: number) => (
    <button type="button" className="shortcuts__chip" disabled={disabled} onClick={() => onChange(next)}>
      <PlanIcon name={icon} />
      {label}
    </button>
  )
  return (
    <div className="shortcuts">
      {chip('check', <Trans>Tout à la maison</Trans>, ALL_HOME_MASK)}
      {chip('sun', <Trans>Midis lun. – ven. dehors</Trans>, weekdayLunchesOut)}
      {chip('moon', <Trans>Tous les soirs</Trans>, allEvenings)}
    </div>
  )
}

/** Carte « Repas à la maison » (24b, 24c) : compteur « N sur 14 », raccourcis, grille, aide. */
export function HomeMealsCard({
  mask,
  onChange,
  modified = false,
}: {
  mask: number
  onChange: (mask: number) => void
  modified?: boolean
}) {
  const n = homeCount(mask)
  return (
    <section className={`plan-card-edit${modified ? ' is-modified' : ''}`} aria-labelledby="home-meals-title">
      <div className="plan-card-edit__head">
        <h2 id="home-meals-title" className="plan-card-edit__title">
          <Trans>Repas à la maison</Trans>
        </h2>
        {modified && (
          <span className="field__modified">
            <Trans>● modifié</Trans>
          </span>
        )}
        <span className="plan-card-edit__count" aria-live="polite">
          <Trans>
            <b>{n}</b> sur 14
          </Trans>
        </span>
      </div>
      <PlanningShortcuts mask={mask} onChange={onChange} />
      <PlanningGrid mask={mask} onChange={onChange} />
      <p className="plan-card-edit__help">
        <Trans>Touche « Midi » ou « Soir » pour basculer toute la colonne, ou un jour pour basculer sa ligne.</Trans>
      </p>
    </section>
  )
}

/**
 * Interrupteur « Utiliser par défaut ». Sur le planning par défaut, il est
 * activé et verrouillé : on n'en sort qu'en choisissant un autre planning.
 */
export function DefaultSwitch({
  childName,
  checked,
  locked,
  modified = false,
  onChange,
}: {
  childName: string
  checked: boolean
  locked: boolean
  modified?: boolean
  onChange: (checked: boolean) => void
}) {
  return (
    <div className={`plan-default${modified ? ' is-modified' : ''}`}>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-disabled={locked || undefined}
        className={`switchrow plan-default__row${locked ? ' is-locked' : ''}`}
        onClick={() => {
          if (!locked) onChange(!checked)
        }}
      >
        <span className="switchrow__text">
          <span className="set-row__title">
            <Trans>Utiliser par défaut</Trans>
          </span>
          <span className="set-row__sub">
            <Trans>Chaque nouvelle semaine de {childName} suit ce planning.</Trans>
          </span>
        </span>
        <span className="switch" aria-hidden="true">
          <span className="switch__knob" />
        </span>
      </button>
    </div>
  )
}
