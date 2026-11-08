import { useId } from 'react'
import type { InputHTMLAttributes, ReactNode } from 'react'

// Libellé de champ avec la marque « ● modifié » (brouillon de la fiche).
export function FieldLabel({
  htmlFor,
  children,
  modified,
  modifiedNote,
  aside,
}: {
  htmlFor?: string
  children: ReactNode
  modified?: boolean
  modifiedNote?: ReactNode
  aside?: ReactNode
}) {
  return (
    <div className="field__head">
      <label htmlFor={htmlFor} className="field__label">
        {children}
      </label>
      {modified ? (
        <span className="field__modified">
          ● modifié{modifiedNote ? <> · {modifiedNote}</> : null}
        </span>
      ) : (
        aside
      )}
    </div>
  )
}

export function TextField({
  label,
  modified,
  error,
  big = false,
  ...rest
}: InputHTMLAttributes<HTMLInputElement> & {
  label: ReactNode
  modified?: boolean
  error?: ReactNode
  /** Champ « Nom » de la fiche : 16/700, hauteur min. 48. */
  big?: boolean
}) {
  const id = useId()
  return (
    <div className="field">
      <FieldLabel htmlFor={id} modified={modified}>
        {label}
      </FieldLabel>
      <input
        id={id}
        className={`input${big ? ' input--lg' : ''}${modified ? ' is-modified' : ''}${error ? ' is-error' : ''}`}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-err` : undefined}
        {...rest}
      />
      {error && (
        <span id={`${id}-err`} className="field__error">
          {error}
        </span>
      )}
    </div>
  )
}
