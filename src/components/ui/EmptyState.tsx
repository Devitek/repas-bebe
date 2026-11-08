import type { ReactNode } from 'react'
import { Illustration } from './Illustration'

// État vide : illustration, titre court, une phrase, une seule action.
export function EmptyState({
  illustration,
  title,
  children,
  action,
  secondary,
}: {
  illustration: 'menu' | 'placard'
  title: ReactNode
  children?: ReactNode
  action?: ReactNode
  secondary?: ReactNode
}) {
  return (
    <div className="empty">
      <Illustration name={illustration} />
      <h2 className="empty__title">{title}</h2>
      {children && <p className="empty__text">{children}</p>}
      {action && <div className="empty__action">{action}</div>}
      {secondary}
    </div>
  )
}
