import type { ReactNode } from 'react'
import { Plural, Trans, useLingui } from '@lingui/react/macro'
import { Illustration } from '../ui/Illustration'
import { ShareIcon } from './icons'
import { longDate } from './format'

// Rappels de confidentialité (bandeau sable, cadenas)
export function ShareNote({ children }: { children: ReactNode }) {
  return (
    <div className="share-note">
      <span className="share-note__icon">
        <ShareIcon name="lock" size={18} />
      </span>
      <span className="share-note__text">{children}</span>
    </div>
  )
}

export function PrivacyNote() {
  return (
    <ShareNote>
      <Trans>
        <b>Seules les données des pots partent :</b> jamais le stock, les notes, les menus ni les enfants.
      </Trans>
    </ShareNote>
  )
}

type StepState = 'ok' | 'run' | 'todo'

function Step({ state, title, sub }: { state: StepState; title: ReactNode; sub?: ReactNode }) {
  return (
    <li className={`share-step share-step--${state}`}>
      <span className="share-step__dot" aria-hidden="true">
        {state === 'ok' && <ShareIcon name="check" size={16} />}
      </span>
      <span className="share-step__text">
        <span className="share-step__title">{title}</span>
        {sub && <span className="share-step__sub">{sub}</span>}
      </span>
    </li>
  )
}

// Secondes par code : pause imposée par Open Food Facts, plus la lecture
const SECONDS_PER_CODE = 1.6

// 40b · Comparaison en cours (compteur, barre de progression, étapes)
export function ShareProgress({
  done,
  total,
  sharedAt,
  listing,
}: {
  done: number
  total: number
  sharedAt: string | null
  /** Fiches lues : la liste se prépare. */
  listing: boolean
}) {
  const { t, i18n } = useLingui()
  const shown = listing ? total : Math.min(done, total)
  const ratio = total > 0 ? shown / total : 1
  const left = Math.max(0, total - shown)
  const minutes = Math.max(1, Math.round((left * SECONDS_PER_CODE) / 60))
  const version = sharedAt ? longDate(i18n, sharedAt) : null
  return (
    <div className="share-card share-progress">
      <p className="share-count" aria-live="polite">
        <Trans>
          <span className="share-count__num">{shown}</span>{' '}
          <span className="share-count__of">
            sur <Plural value={total} one="# code comparé" other="# codes comparés" />
          </span>
        </Trans>
      </p>
      <div
        className="share-meter"
        role="progressbar"
        aria-label={t`Codes comparés à Open Food Facts`}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={shown}
      >
        <span className="share-meter__fill" style={{ width: `${Math.round(ratio * 100)}%` }} />
      </div>
      <p className="share-help">
        {left === 0 ? (
          <Trans>Presque fini.</Trans>
        ) : (
          <Plural value={minutes} one="Environ une minute encore." other="Environ # minutes encore." />
        )}
      </p>
      <ol className="share-steps">
        <Step
          state="ok"
          title={<Trans>Base partagée récupérée</Trans>}
          sub={version ? <Trans>Version du {version}</Trans> : undefined}
        />
        <Step
          state={listing ? 'ok' : 'run'}
          title={<Trans>Open Food Facts, code par code</Trans>}
          sub={listing ? undefined : <Trans>Il demande d'y aller doucement : ça prend une minute, c'est normal.</Trans>}
        />
        <Step state={listing ? 'run' : 'todo'} title={<Trans>Préparer ta liste</Trans>} />
      </ol>
    </div>
  )
}

// 40c · Base partagée désactivée : accord avant le téléchargement ponctuel
export function ShareConsent() {
  return (
    <>
      <div className="share-card share-consent">
        <Illustration name="placard" />
        <h2 className="share-consent__title">
          <Trans>D'abord, récupérer la base partagée</Trans>
        </h2>
        <p className="share-consent__text">
          <Trans>
            Pour ne te proposer que les nouveautés, l'app doit télécharger la base partagée une fois. C'est un petit
            fichier de quelques kilo-octets.
          </Trans>
        </p>
        <ul className="share-consent__list">
          <li>
            <ShareIcon name="check" size={16} />
            <span>
              <Trans>
                <b>Rien n'est envoyé</b> à ce stade : on télécharge, c'est tout.
              </Trans>
            </span>
          </li>
          <li>
            <ShareIcon name="check" size={16} />
            <span>
              <Trans>Le réglage « Utiliser la base partagée » reste désactivé : le fichier sert seulement à comparer.</Trans>
            </span>
          </li>
        </ul>
      </div>
      {/* Rappel de l'état du réglage (non modifiable ici) */}
      <div className="set-list share-switch-recap">
        <div className="set-row">
          <span className="set-row__text">
            <span className="set-row__title">
              <Trans>Utiliser la base partagée</Trans>
            </span>
            <span className="set-row__sub">
              <Trans>Désactivé : l'app ne contacte le site qui la publie que si tu le demandes.</Trans>
            </span>
          </span>
          <span className="switch" aria-hidden="true">
            <span className="switch__knob" />
          </span>
        </div>
      </div>
    </>
  )
}
