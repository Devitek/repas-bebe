import { Link } from '@tanstack/react-router'
import { Trans, useLingui } from '@lingui/react/macro'
import { ChildAvatar } from '../ChildAvatar'
import type { ChildInfo } from '../../lib/child'
import { ProfileIcon } from './icons'

// Vignette de la mire (20a-d) : photo du téléphone ou avatar, prénom dessous.
// En mode gestion (20c), une pastille crayon indique qu'on ouvre le profil.
export function MireTile({ child, manage, onPick }: { child: ChildInfo; manage: boolean; onPick: () => void }) {
  const { t } = useLingui()
  const name = child.name
  return (
    <button
      type="button"
      className="tile"
      onClick={onPick}
      aria-label={manage ? t`Modifier le profil de ${name}` : undefined}
    >
      <span className="tile__v">
        <ChildAvatar child={child} size={160} shape="square" />
        {manage && (
          <span className="tile__edit" aria-hidden="true">
            <ProfileIcon name="pencil" />
          </span>
        )}
      </span>
      <span className="tile__n">{name}</span>
    </button>
  )
}

export function MireAddTile() {
  return (
    <Link to="/enfants/nouveau" className="tile tile--add">
      <span className="tile__v" aria-hidden="true">
        <ProfileIcon name="plus" size={36} />
      </span>
      <span className="tile__n">
        <Trans>Ajouter un enfant</Trans>
      </span>
    </Link>
  )
}
