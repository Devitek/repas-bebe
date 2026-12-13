import { Trans, useLingui } from '@lingui/react/macro'
import { Button } from '../ui'
import type { CameraState } from './useCamera'

// Zone caméra : repos (bouton « Démarrer la caméra »), active (cadre de
// visée), en pause (image figée) ou refusée (explication + « Réessayer »).
// Partagée par le Scanner et l'inventaire.
export function CameraView({
  viewId,
  state,
  onStart,
  compact = false,
  pausedLabel,
}: {
  viewId: string
  state: CameraState
  onStart: () => void
  /** Zone de démarrage réduite (un résultat est déjà affiché dessous). */
  compact?: boolean
  /** Par défaut « en pause · image figée ». */
  pausedLabel?: string
}) {
  const { t } = useLingui()
  if (state === 'denied') {
    return (
      <div className="cam-denied" role="alert">
        <h2 className="cam-denied__title">
          <Trans>La caméra n'est pas accessible</Trans>
        </h2>
        <p className="cam-denied__text">
          <Trans>
            Le navigateur l'a refusée, ou la page n'est pas ouverte en <b>https://</b>. Tu peux autoriser la caméra dans
            les réglages du navigateur, ou taper le code-barres juste en dessous.
          </Trans>
        </p>
        <div>
          <Button variant="secondary" size="sm" onClick={onStart}>
            <Trans>Réessayer</Trans>
          </Button>
        </div>
      </div>
    )
  }
  return (
    <div className={`cam cam--${state}${state === 'idle' && compact ? ' is-compact' : ''}`}>
      <div id={viewId} className="cam__video" />
      {state === 'idle' && (
        <div className="cam__idle">
          <span className="cam__frame cam__frame--idle" aria-hidden="true" />
          <Button size="xl" onClick={onStart} icon={<span className="cam__btn-icon" />}>
            <Trans>Démarrer la caméra</Trans>
          </Button>
        </div>
      )}
      {(state === 'live' || state === 'starting') && (
        <>
          <span className="cam__frame cam__frame--live" aria-hidden="true">
            <span className="cam__laser" />
          </span>
          <span className="cam__hint" role="status">
            {state === 'starting' ? t`Démarrage de la caméra…` : t`Place le code-barres dans le cadre`}
          </span>
        </>
      )}
      {state === 'paused' && (
        <>
          <span className="cam__frame cam__frame--paused" aria-hidden="true" />
          <span className="cam__tag">{pausedLabel ?? t`en pause · image figée`}</span>
        </>
      )}
    </div>
  )
}
