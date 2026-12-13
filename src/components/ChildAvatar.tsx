import { useLingui } from '@lingui/react/macro'
import { avatarUrl, useChildrenLocal } from '../lib/child'
import type { ChildInfo } from '../lib/child'

// Avatar d'un enfant : sa photo si elle est sur ce téléphone, sinon son avatar
// illustré. Rond (en-tête, listes) ou carré arrondi (mire, profil).
export function ChildAvatar({
  child,
  size,
  shape = 'round',
  photo: photoOverride,
}: {
  child: Pick<ChildInfo, 'id' | 'name' | 'avatar'>
  size: number
  shape?: 'round' | 'square'
  /** Photo à afficher à la place de celle du téléphone (brouillon du profil) ; null : l'avatar. */
  photo?: string | null
}) {
  const { t } = useLingui()
  const local = useChildrenLocal()
  const photo = photoOverride !== undefined ? photoOverride : local[child.id]?.photo
  const name = child.name
  return (
    <img
      className={`child-avatar child-avatar--${shape}`}
      src={photo ?? avatarUrl(child.avatar)}
      width={size}
      height={size}
      alt={t`Avatar de ${name}`}
      draggable={false}
    />
  )
}
