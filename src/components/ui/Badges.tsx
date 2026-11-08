import type { ReactNode } from 'react'
import { CATEGORY } from '../../lib/categories'
import type { Category } from '../../db/schema'

// Badge de catégorie : toujours le libellé (« Bœuf »), jamais le code interne.
export function CategoryBadge({ category }: { category: string | null | undefined }) {
  if (!category || !(category in CATEGORY)) return null
  const c = CATEGORY[category as Category]
  return (
    <span className="badge badge--cat" style={{ background: c.bg, color: c.ink }}>
      <span className="badge__dot" style={{ background: c.ink }} aria-hidden="true" />
      {c.label}
    </span>
  )
}

export type StatusKind = 'soir' | 'fallback' | 'rupture' | 'bas' | 'suggestion' | 'aujourdhui'

const STATUS: Record<StatusKind, string> = {
  soir: '☾ Soir',
  fallback: '! pot du midi',
  rupture: 'Rupture',
  bas: "Plus qu'un",
  suggestion: '★ Suggestion',
  aujourdhui: "Aujourd'hui",
}

export function StatusBadge({ kind, children }: { kind: StatusKind; children?: ReactNode }) {
  return <span className={`badge badge--${kind}`}>{children ?? STATUS[kind]}</span>
}

// Remarque discrète (feuille « Remplacer ») : « proche de la veille »…
export function RemarkTag({ children }: { children: ReactNode }) {
  return <span className="remark">{children}</span>
}
