import type { ReactNode } from 'react'

export type BannerKind = 'info' | 'alerte' | 'succes' | 'rapprochement' | 'erreur'

const ICON: Record<BannerKind, string> = {
  info: 'i',
  alerte: '!',
  succes: '✓',
  rapprochement: '=',
  erreur: '!',
}

// Bandeau : pastille d'icône + début du message en gras.
export function Banner({
  kind,
  lead,
  children,
  action,
}: {
  kind: BannerKind
  lead?: ReactNode
  children?: ReactNode
  action?: ReactNode
}) {
  return (
    <div className={`banner banner--${kind}`} role={kind === 'erreur' ? 'alert' : 'status'}>
      <span className="banner__icon" aria-hidden="true">
        {ICON[kind]}
      </span>
      <span className="banner__text">
        {lead && <b>{lead}</b>} {children}
        {action && <span className="banner__action">{action}</span>}
      </span>
    </div>
  )
}
