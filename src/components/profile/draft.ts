// Brouillon d'un profil enfant (création et modification).
// Le prénom et l'avatar vont au serveur ; la photo et la date de naissance
// restent sur le téléphone (writeChildLocal).
import { AVATARS } from '../../db/schema'
import type { Avatar } from '../../db/schema'

export type ProfileDraft = {
  name: string
  avatar: Avatar
  /** Photo (dataURL) gardée sur ce téléphone, null sans photo. */
  photo: string | null
  /** AAAA-MM-JJ, '' si non renseignée. */
  birthDate: string
}

/** Premier avatar libre (rendu serveur : déterministe). */
export function firstFreeAvatar(taken: Avatar[]): Avatar {
  return AVATARS.find((a) => !taken.includes(a)) ?? AVATARS[0]
}

/** Avatar au hasard parmi ceux pas encore pris (tous s'ils le sont tous). */
export function randomFreeAvatar(taken: Avatar[]): Avatar {
  const free = AVATARS.filter((a) => !taken.includes(a))
  const pool = free.length > 0 ? free : [...AVATARS]
  return pool[Math.floor(Math.random() * pool.length)]
}

/** Date de naissance dans le futur (comparaison de chaînes ISO). */
export function isFutureDate(birthDate: string, today: string): boolean {
  return !!birthDate && !!today && birthDate > today
}
