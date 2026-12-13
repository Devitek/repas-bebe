import type { ReactNode } from 'react'
import type { MessageDescriptor } from '@lingui/core'
import { msg } from '@lingui/core/macro'
import { useLingui } from '@lingui/react/macro'
import { CATEGORY } from '../../lib/categories'
import type { Category } from '../../db/schema'

// Badge de catégorie : toujours le libellé (« Bœuf »), jamais le code interne.
export function CategoryBadge({ category }: { category: string | null | undefined }) {
  const { i18n } = useLingui()
  if (!category || !(category in CATEGORY)) return null
  const c = CATEGORY[category as Category]
  return (
    <span className="badge badge--cat" style={{ background: c.bg, color: c.ink }}>
      <span className="badge__dot" style={{ background: c.ink }} aria-hidden="true" />
      {i18n._(c.label)}
    </span>
  )
}

export type StatusKind = 'soir' | 'fallback' | 'rupture' | 'bas' | 'suggestion' | 'aujourdhui'

const STATUS: Record<StatusKind, MessageDescriptor> = {
  soir: msg`☾ Soir`,
  fallback: msg`! pot du midi`,
  rupture: msg`Rupture`,
  bas: msg`Plus qu'un`,
  suggestion: msg`★ Suggestion`,
  aujourdhui: msg`Aujourd'hui`,
}

export function StatusBadge({ kind, children }: { kind: StatusKind; children?: ReactNode }) {
  const { i18n } = useLingui()
  return <span className={`badge badge--${kind}`}>{children ?? i18n._(STATUS[kind])}</span>
}

// Remarque discrète (feuille « Remplacer ») : « proche de la veille »…
export function RemarkTag({ children }: { children: ReactNode }) {
  return <span className="remark">{children}</span>
}
