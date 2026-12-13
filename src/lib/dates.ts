// Dates « locales » au format ISO (AAAA-MM-JJ), sans décalage UTC.
// Les libellés suivent la langue de l'instance Lingui passée en paramètre.
import type { I18n } from '@lingui/core'
import { t } from '@lingui/core/macro'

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

function capitalize(s: string): string {
  return s ? `${s[0].toLocaleUpperCase()}${s.slice(1)}` : s
}

/** « mercredi » / « Wednesday » */
export function dayName(i18n: I18n, iso: string): string {
  return new Intl.DateTimeFormat(i18n.locale, { weekday: 'long' }).format(parse(iso))
}

/** « Mercredi 11 » / « Wednesday 11 » */
export function dayLabel(i18n: I18n, iso: string): string {
  // Un message plutôt qu'Intl { weekday, day } : en anglais, Intl donne « 7 Monday ».
  const weekday = capitalize(dayName(i18n, iso))
  const day = parse(iso).getDate()
  return t(i18n)`${weekday} ${day}`
}

/** « Semaine du 9 au 15 novembre » / « du 27 octobre au 2 novembre » */
export function weekRangeLabel(i18n: I18n, weekStart: string): string {
  const a = parse(weekStart)
  const b = parse(addDaysIso(weekStart, 6))
  const monthOf = (d: Date) => new Intl.DateTimeFormat(i18n.locale, { month: 'long' }).format(d)
  const from = a.getDate()
  const to = b.getDate()
  const month = monthOf(b)
  if (a.getMonth() === b.getMonth()) return t(i18n)`Semaine du ${from} au ${to} ${month}`
  const fromMonth = monthOf(a)
  return t(i18n)`Semaine du ${from} ${fromMonth} au ${to} ${month}`
}

/** « lundi, mardi et jeudi » / « Monday, Tuesday, and Thursday » */
export function joinList(i18n: I18n, items: string[]): string {
  return new Intl.ListFormat(i18n.locale, { style: 'long', type: 'conjunction' }).format(items)
}
