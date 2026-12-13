import { useEffect, useState } from 'react'
import { useLingui } from '@lingui/react/macro'

type Props = {
  value: number
  onChange: (value: number) => void
  min?: number
  max?: number
  size?: 'xl' | 'compact'
  /** XL : unité sous le chiffre (« pot » / « pots »). */
  unit?: (value: number) => string
  /** XL : le chiffre central est un champ que l'on peut taper. */
  editable?: boolean
  /** Contour accent (champ modifié dans un brouillon). */
  modified?: boolean
  disabled?: boolean
  label: string
  /** Préfixe affiché devant le nombre (ex. « × » pour les codes-barres). */
  prefix?: string
}

export function Stepper({
  value,
  onChange,
  min = 0,
  max = Number.POSITIVE_INFINITY,
  size = 'compact',
  unit,
  editable = false,
  modified = false,
  disabled = false,
  label,
  prefix,
}: Props) {
  const { t } = useLingui()
  const atMin = value <= min
  const atMax = value >= max
  const zero = value === 0 && min === 0
  const set = (v: number) => onChange(Math.max(min, Math.min(max, v)))

  return (
    <div
      className={`stepper stepper--${size}${zero ? ' stepper--zero' : ''}${modified ? ' is-modified' : ''}`}
      role="group"
      aria-label={label}
    >
      <button
        type="button"
        className="stepper__btn"
        onClick={() => set(value - 1)}
        disabled={disabled || atMin}
        aria-label={t`Retirer un (${label})`}
      >
        −
      </button>
      <span className="stepper__value">
        {editable ? (
          <label className="stepper__field">
            <EditableNumber value={value} min={min} max={max} onCommit={set} label={label} disabled={disabled} />
            {unit && <span className="stepper__field-unit">{unit(value)}</span>}
          </label>
        ) : (
          <span className="stepper__num" aria-live="polite">
            {prefix}
            {value}
          </span>
        )}
        {unit && size === 'xl' && !editable && <span className="stepper__unit">{unit(value)}</span>}
      </span>
      <button
        type="button"
        className="stepper__btn"
        onClick={() => set(value + 1)}
        disabled={disabled || atMax}
        aria-label={t`Ajouter un (${label})`}
      >
        +
      </button>
    </div>
  )
}

// Nombre tapable (inventaire) : la valeur n'est validée qu'au blur / Entrée,
// pour pouvoir effacer le champ sans qu'il se remette aussitôt à la borne.
function EditableNumber({
  value,
  min,
  max,
  onCommit,
  label,
  disabled,
}: {
  value: number
  min: number
  max: number
  onCommit: (v: number) => void
  label: string
  disabled?: boolean
}) {
  const [text, setText] = useState(String(value))
  useEffect(() => setText(String(value)), [value])
  const commit = () => {
    const n = Number.parseInt(text, 10)
    if (Number.isNaN(n)) setText(String(value))
    else onCommit(Math.max(min, Math.min(max, n)))
  }
  return (
    <input
      className="stepper__input"
      inputMode="numeric"
      pattern="[0-9]*"
      aria-label={label}
      value={text}
      disabled={disabled}
      onChange={(e) => setText(e.target.value.replace(/\D/g, ''))}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          e.preventDefault()
          commit()
          ;(e.target as HTMLInputElement).blur()
        }
      }}
    />
  )
}
