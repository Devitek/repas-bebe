import { Trans, useLingui } from '@lingui/react/macro'
import { ConfirmSheet } from '../ConfirmSheet'
import { Banner } from '../ui'
import { ProfileIcon } from './icons'

// 21d · Supprimer un profil : ce qui est effacé sur tous les appareils, et le
// stock rassuré (arbitrage 4 : les pots décomptés à venir reviennent).
export function DeleteChildSheet({
  open,
  name,
  loading,
  onConfirm,
  onClose,
}: {
  open: boolean
  name: string
  loading: boolean
  onConfirm: () => void
  onClose: () => void
}) {
  const { t } = useLingui()
  return (
    <ConfirmSheet
      open={open}
      title={t`Supprimer le profil de ${name} ?`}
      cancelLabel={t`Garder`}
      confirmLabel={t`Supprimer ${name}`}
      confirmVariant="danger-solid"
      loading={loading}
      onConfirm={onConfirm}
      onClose={onClose}
    >
      <div className="delsheet">
        <p className="sheet__text">
          <Trans>Sur tous les appareils, on efface :</Trans>
        </p>
        <ul className="delsheet__list">
          <li>
            <ProfileIcon name="menu" size={18} />
            <Trans>ses menus, passés et à venir</Trans>
          </li>
          <li>
            <ProfileIcon name="check" size={18} />
            <Trans>ses notes « Adoré », « Bof », « Pas aimé »</Trans>
          </li>
          <li>
            <ProfileIcon name="calendar" size={18} />
            <Trans>ses plannings et ses autorisations d'âge</Trans>
          </li>
        </ul>
        <Banner kind="succes" lead={t`Le stock ne bouge pas.`}>
          <Trans>Les pots de ses repas à venir déjà décomptés reviennent dans le placard.</Trans>
        </Banner>
      </div>
    </ConfirmSheet>
  )
}
