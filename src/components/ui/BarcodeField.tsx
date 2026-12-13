import { useId } from 'react'
import { useLingui } from '@lingui/react/macro'
import { digitsOnly, eanStatus, formatTyping } from '../../lib/ean'

// Champ code-barres : clavier numérique, groupage 1-6-6 à l'affichage
// seulement, validation du chiffre de contrôle EAN-8 / EAN-13.
export function BarcodeField({
  value,
  onChange,
  label,
  hideLabel = false,
  placeholder = '3 288131 510606',
  error,
  validate = true,
  autoFocus,
  highlight = false,
  onEnter,
}: {
  value: string
  onChange: (digits: string) => void
  label: string
  hideLabel?: boolean
  placeholder?: string
  /** Erreur externe (ex. « déjà utilisé ») ; prioritaire sur la validation. */
  error?: string | null
  /** Affiche l'erreur de chiffre de contrôle quand le code est complet. */
  validate?: boolean
  autoFocus?: boolean
  /** Mise en avant (caméra refusée) : bord accent. */
  highlight?: boolean
  onEnter?: () => void
}) {
  const { t } = useLingui()
  const id = useId()
  const status = eanStatus(value)
  const invalidMsg = t`Le dernier chiffre ne correspond pas. Compare avec l'étiquette.`
  const message = error ?? (validate && status === 'invalid' ? invalidMsg : null)
  return (
    <div className="barcode-field">
      <label htmlFor={id} className={hideLabel ? 'sr-only' : 'field__label'}>
        {label}
      </label>
      <input
        id={id}
        className={`barcode-field__input${message ? ' is-error' : ''}${highlight ? ' is-highlight' : ''}`}
        inputMode="numeric"
        autoComplete="off"
        enterKeyHint="done"
        placeholder={placeholder}
        value={formatTyping(value)}
        autoFocus={autoFocus}
        aria-invalid={message ? true : undefined}
        aria-describedby={message ? `${id}-err` : undefined}
        onChange={(e) => onChange(digitsOnly(e.target.value).slice(0, 13))}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && onEnter) {
            e.preventDefault()
            onEnter()
          }
        }}
      />
      {message && (
        <span id={`${id}-err`} className="field__error">
          {message}
        </span>
      )}
    </div>
  )
}
