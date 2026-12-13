import { Plural } from '@lingui/react/macro'
import { homeCount, isHome } from '../../lib/planning'
import type { Slot } from '../../lib/planning'

// Aperçu 7 × 2 d'un planning (23a, 24a) : une rangée Midi, une rangée Soir,
// une pastille par jour (verte à la maison, beige dehors). Décoratif : le
// compte « N repas à la maison sur 14 » l'accompagne toujours.
const DAYS = [0, 1, 2, 3, 4, 5, 6]
const SLOTS: Slot[] = ['midi', 'soir']

export function MiniGrid({ mask }: { mask: number }) {
  return (
    <span className="mini" aria-hidden="true">
      {SLOTS.map((slot) =>
        DAYS.map((d) => <i key={`${slot}${d}`} className={isHome(mask, d, slot) ? undefined : 'is-out'} />),
      )}
    </span>
  )
}

/** « 9 repas à la maison sur 14 ». */
export function HomeCount({ mask }: { mask: number }) {
  const n = homeCount(mask)
  return <Plural value={n} one="# repas à la maison sur 14" other="# repas à la maison sur 14" />
}
