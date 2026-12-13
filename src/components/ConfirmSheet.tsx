import type { ReactNode } from 'react'
import { useLingui } from '@lingui/react/macro'
import { BottomSheet, Button } from './ui'
import type { ButtonVariant } from './ui'

// Confirmation en feuille du bas : texte, puis « Annuler » + action.
export function ConfirmSheet({
  open,
  title,
  children,
  cancelLabel,
  confirmLabel,
  confirmVariant = 'primary',
  loading = false,
  onConfirm,
  onClose,
  onCancel,
}: {
  open: boolean
  title: ReactNode
  children?: ReactNode
  cancelLabel?: string
  confirmLabel: string
  confirmVariant?: ButtonVariant
  loading?: boolean
  onConfirm: () => void
  /** Fermeture (✕, Échap, voile). */
  onClose: () => void
  /** Bouton d'annulation, si différent de la fermeture (ex. « Quitter sans enregistrer »). */
  onCancel?: () => void
}) {
  const { t } = useLingui()
  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={title}
      footer={
        <>
          <Button variant="secondary" className="sheet__cancel" onClick={onCancel ?? onClose} disabled={loading}>
            {cancelLabel ?? t`Annuler`}
          </Button>
          <Button variant={confirmVariant} onClick={onConfirm} loading={loading}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      {children}
    </BottomSheet>
  )
}
