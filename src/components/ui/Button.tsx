import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { Spinner } from './Spinner'

export type ButtonVariant =
  | 'primary' // accent plein
  | 'secondary' // blanc, contour --bord
  | 'confirm' // succès plein (fusion)
  | 'link' // texte accent
  | 'danger' // contour erreur
  | 'danger-solid' // erreur plein
  | 'dark' // fond --texte (bouton « OK » du champ code)

export type ButtonSize = 'sm' | 'md' | 'xl'

export function buttonClass(
  variant: ButtonVariant = 'primary',
  size: ButtonSize = 'md',
  block = false,
  extra = '',
): string {
  return ['btn', `btn--${variant}`, `btn--${size}`, block ? 'btn--block' : '', extra]
    .filter(Boolean)
    .join(' ')
}

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant
  size?: ButtonSize
  block?: boolean
  /** Bloque le bouton et affiche un spinner + le libellé au participe. */
  loading?: boolean
  loadingLabel?: ReactNode
  icon?: ReactNode
  /** Sous-libellé (ex. bouton fixe du scanner). */
  sub?: ReactNode
}

export function Button({
  variant = 'primary',
  size = 'md',
  block,
  loading,
  loadingLabel,
  icon,
  sub,
  className,
  children,
  disabled,
  type = 'button',
  ...rest
}: Props) {
  return (
    <button
      type={type}
      className={buttonClass(variant, size, block, [loading ? 'is-loading' : '', sub ? 'btn--with-sub' : '', className ?? ''].join(' ').trim())}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading ? (
        <>
          <Spinner onDark={variant !== 'secondary' && variant !== 'link' && variant !== 'danger'} />
          <span>{loadingLabel ?? children}</span>
        </>
      ) : (
        <>
          {icon && <span className="btn__icon" aria-hidden="true">{icon}</span>}
          {sub ? (
            <span className="btn__stack">
              <span>{children}</span>
              <span className="btn__sub">{sub}</span>
            </span>
          ) : (
            children
          )}
        </>
      )}
    </button>
  )
}
