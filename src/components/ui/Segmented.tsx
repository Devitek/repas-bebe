import type { ReactNode } from 'react'
import { Trans } from '@lingui/react/macro'

export type SegmentOption<T extends string> = { value: T; label: ReactNode; sub?: ReactNode }

// Contrôle segmenté (Midi / Soir) — sémantique de groupe radio.
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
  modified = false,
  disabled = false,
}: {
  options: SegmentOption<T>[]
  value: T
  onChange: (value: T) => void
  label: string
  modified?: boolean
  disabled?: boolean
}) {
  return (
    <div className={`segmented${modified ? ' is-modified' : ''}`} role="radiogroup" aria-label={label}>
      {options.map((o) => {
        const active = o.value === value
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            disabled={disabled}
            className={`segmented__opt${active ? ' is-active' : ''}`}
            onClick={() => !active && onChange(o.value)}
          >
            <span>{o.label}</span>
            {o.sub && <span className="segmented__sub">{o.sub}</span>}
          </button>
        )
      })}
    </div>
  )
}

export const SLOT_OPTIONS: SegmentOption<'midi' | 'soir'>[] = [
  { value: 'midi', label: <Trans>☀ Midi</Trans> },
  { value: 'soir', label: <Trans>☾ Soir</Trans> },
]
