import { Link, useRouter } from '@tanstack/react-router'
import { useEffect, useRef, useState } from 'react'
import { Trans, useLingui } from '@lingui/react/macro'
import { BottomSheet } from '../ui'
import { ChildAvatar } from '../ChildAvatar'
import { ageInMonths, ageLabel, useChildrenLocal } from '../../lib/child'
import type { ChildInfo } from '../../lib/child'
import { chooseChild } from '../../lib/profile'
import { useProfile } from '../../lib/useProfile'
import { isoLocal } from '../../lib/dates'

// Icônes au trait des maquettes du brief n° 2 (sélecteur et réglages).
const ICONS = {
  down: <path d="M7 10l5 5 5-5" />,
  right: <path d="M10 7l5 5-5 5" />,
  plus: <path d="M12 5v14M5 12h14" />,
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  // Roue crantée des Réglages (tracé d'après Lucide « settings », licence ISC) :
  // l'ancien dessin, un cercle entouré de rayons, se lisait comme un soleil.
  gear: (
    <>
      <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  users: (
    <>
      <circle cx="9" cy="9" r="3.5" />
      <path d="M3 19c.8-3.3 3.2-5 6-5s5.2 1.7 6 5" />
      <path d="M16 5.5a3.5 3.5 0 010 7M18 14c1.6.7 2.6 2.4 3 5" />
    </>
  ),
  globe: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M3.5 12h17M12 3.5c2.5 2.6 3.5 5.4 3.5 8.5s-1 5.9-3.5 8.5c-2.5-2.6-3.5-5.4-3.5-8.5s1-5.9 3.5-8.5z" />
    </>
  ),
  share: (
    <>
      <circle cx="6" cy="12" r="2.5" />
      <circle cx="18" cy="6" r="2.5" />
      <circle cx="18" cy="18" r="2.5" />
      <path d="M8.2 10.8l7.6-3.6M8.2 13.2l7.6 3.6" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 11v5M12 8h.01" />
    </>
  ),
  book: (
    <>
      <path d="M5 5.5A1.5 1.5 0 016.5 4H19v14H6.5A1.5 1.5 0 005 19.5z" />
      <path d="M5 19.5A1.5 1.5 0 006.5 21H19" />
    </>
  ),
  code: <path d="M9 8l-4 4 4 4M15 8l4 4-4 4" />,
  ext: (
    <>
      <path d="M14 5h5v5M19 5l-8 8" />
      <path d="M17 14v4a1.5 1.5 0 01-1.5 1.5h-9A1.5 1.5 0 015 18V8.5A1.5 1.5 0 016.5 7H10" />
    </>
  ),
}

export type IconName = keyof typeof ICONS

export function Ico({ name, size = 20 }: { name: IconName; size?: number }) {
  return (
    <svg className="icon set-ico" viewBox="0 0 24 24" style={{ width: size, height: size }} aria-hidden="true">
      {ICONS[name]}
    </svg>
  )
}

/** Âge de chaque enfant d'après la date de naissance gardée sur ce téléphone (sinon null). */
export function useChildAges(): (child: ChildInfo) => string | null {
  const { i18n } = useLingui()
  const local = useChildrenLocal()
  const today = isoLocal(new Date())
  return (child) => {
    const birthDate = local[child.id]?.birthDate
    return birthDate ? ageLabel(i18n, ageInMonths(birthDate, today)) : null
  }
}

// Enfant courant dans l'en-tête (22a) et sélecteur « Pour qui ? » (22b).
// `place` : « menu » (rangée du haut du Menu, mobile : feuille du bas) ou
// « topbar » (barre du haut, ordinateur : menu déroulant sous la pilule).
export function ChildSwitcher({ place }: { place: 'menu' | 'topbar' }) {
  const { t } = useLingui()
  const router = useRouter()
  const { children, current, several } = useProfile()
  const ageOf = useChildAges()
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const pillRef = useRef<HTMLButtonElement>(null)
  const dropdown = place === 'topbar'

  // Menu déroulant : se ferme au clic à côté et avec Échap
  useEffect(() => {
    if (!open || !dropdown) return
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        pillRef.current?.focus()
      }
    }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open, dropdown])

  if (!current) return null
  const name = current.name

  // Un seul enfant : avatar et prénom sans fond (→ son profil) et roue « Réglages »
  if (!several) {
    return (
      <div className={`child-switch child-switch--${place} is-solo`}>
        <Link
          to="/enfants/$id"
          params={{ id: String(current.id) }}
          className="child-pill child-pill--solo"
          aria-label={t`Profil de ${name}`}
        >
          <ChildAvatar child={current} size={32} />
          <span className="child-pill__name">{name}</span>
        </Link>
        <Link to="/reglages" className="child-gear" aria-label={t`Réglages`}>
          <Ico name="gear" size={24} />
        </Link>
      </div>
    )
  }

  const age = ageOf(current)
  const pick = (id: number) => {
    setOpen(false)
    if (id !== current.id) void chooseChild(router, id)
  }

  const rows = (
    <>
      {children.map((c) => {
        const on = c.id === current.id
        const childAge = ageOf(c)
        return (
          <button
            key={c.id}
            type="button"
            className={`lrow lrow--child${on ? ' is-on' : ''}`}
            aria-current={on ? 'true' : undefined}
            onClick={() => pick(c.id)}
          >
            <ChildAvatar child={c} size={44} />
            <span className="lrow__text">
              <span className="lrow__title">{c.name}</span>
              {childAge && <span className="lrow__sub">{childAge}</span>}
            </span>
            {on && (
              <span className="lrow__check">
                <Ico name="check" />
              </span>
            )}
          </button>
        )
      })}
      {dropdown && <span className="child-menu__sep" aria-hidden="true" />}
      <Link to="/enfants" search={{ gerer: true }} className="lrow" onClick={() => setOpen(false)}>
        <span className="lrow__box">
          <Ico name="users" />
        </span>
        <span className="lrow__title">
          <Trans>Gérer les profils</Trans>
        </span>
      </Link>
      <Link to="/reglages" className="lrow" onClick={() => setOpen(false)}>
        <span className="lrow__box">
          <Ico name="gear" />
        </span>
        <span className="lrow__title">
          <Trans>Réglages</Trans>
        </span>
      </Link>
    </>
  )

  return (
    <div ref={rootRef} className={`child-switch child-switch--${place}`}>
      <button
        ref={pillRef}
        type="button"
        className="child-pill"
        aria-haspopup={dropdown ? 'true' : 'dialog'}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        <ChildAvatar child={current} size={32} />
        <span className="child-pill__name">{name}</span>
        {age && <span className="child-pill__age">{age}</span>}
        <span className="child-pill__chev">
          <Ico name="down" size={18} />
        </span>
      </button>
      {dropdown ? (
        open && (
          <div className="child-menu" role="group" aria-label={t`Pour qui ?`}>
            {rows}
          </div>
        )
      ) : (
        <BottomSheet open={open} onClose={() => setOpen(false)} title={t`Pour qui ?`}>
          <div className="set-list">{rows}</div>
        </BottomSheet>
      )}
    </div>
  )
}
