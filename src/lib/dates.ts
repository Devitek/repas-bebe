// Dates « locales » au format ISO (AAAA-MM-JJ), sans décalage UTC.

const DAYS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche']
const MONTHS = [
  'janvier', 'février', 'mars', 'avril', 'mai', 'juin',
  'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre',
]

export function isoLocal(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${day}`
}

function parse(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function addDaysIso(iso: string, n: number): string {
  const d = parse(iso)
  d.setDate(d.getDate() + n)
  return isoLocal(d)
}

/** « mercredi » */
export function dayName(iso: string): string {
  return DAYS[(parse(iso).getDay() + 6) % 7]
}

/** « Mercredi 11 » */
export function dayLabel(iso: string): string {
  const name = dayName(iso)
  return `${name[0].toUpperCase()}${name.slice(1)} ${parse(iso).getDate()}`
}

/** « Semaine du 9 au 15 novembre » / « du 27 octobre au 2 novembre » */
export function weekRangeLabel(weekStart: string): string {
  const a = parse(weekStart)
  const b = parse(addDaysIso(weekStart, 6))
  const from = a.getMonth() === b.getMonth() ? `${a.getDate()}` : `${a.getDate()} ${MONTHS[a.getMonth()]}`
  return `Semaine du ${from} au ${b.getDate()} ${MONTHS[b.getMonth()]}`
}

/** « lundi, mardi et jeudi » */
export function joinFr(items: string[]): string {
  if (items.length <= 1) return items.join('')
  return `${items.slice(0, -1).join(', ')} et ${items.at(-1)}`
}
