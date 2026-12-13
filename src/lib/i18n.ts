// Langues de l'interface (Lingui). Module isomorphe : utilisé par le rendu
// serveur, le navigateur et les fonctions serveur.
//
// Les deux catalogues sont petits : ils sont chargés d'office, ce qui évite
// tout chargement asynchrone (et tout flash de langue) au rendu serveur.
import { setupI18n } from '@lingui/core'
import type { I18n } from '@lingui/core'
import { messages as fr } from '../locales/fr/messages.po'
import { messages as en } from '../locales/en/messages.po'

export const LOCALES = { fr: 'Français', en: 'English' } as const
export type Locale = keyof typeof LOCALES
export const DEFAULT_LOCALE: Locale = 'fr'

/** Cookie du choix manuel de langue, mémorisé sur l'appareil. */
export const LOCALE_COOKIE = 'repas-lang'

export function isLocale(value: unknown): value is Locale {
  return typeof value === 'string' && Object.hasOwn(LOCALES, value)
}

/**
 * Langue à utiliser : le choix manuel (cookie), sinon la première langue
 * connue de l'en-tête Accept-Language, sinon le français.
 */
export function pickLocale(cookie?: string | null, acceptLanguage?: string | null): Locale {
  if (isLocale(cookie)) return cookie
  const wanted = (acceptLanguage ?? '')
    .split(',')
    .map((part) => {
      const [tag, ...params] = part.trim().split(';')
      const q = params.map((p) => p.trim()).find((p) => p.startsWith('q='))
      return { lang: tag.toLowerCase().split('-')[0], q: q ? Number(q.slice(2)) : 1 }
    })
    .filter((x) => x.lang && Number.isFinite(x.q) && x.q > 0)
    .sort((a, b) => b.q - a.q)
  return wanted.map((x) => x.lang).find(isLocale) ?? DEFAULT_LOCALE
}

/** Une instance par requête (serveur) ou par langue affichée (navigateur). */
export function createI18n(locale: Locale): I18n {
  return setupI18n({ locale, messages: { fr, en } })
}

/** Lit le choix de langue dans les cookies du navigateur. */
export function readLocaleCookie(cookies: string): Locale | null {
  const value = cookies
    .split(';')
    .map((c) => c.trim().split('='))
    .find(([name]) => name === LOCALE_COOKIE)?.[1]
  return isLocale(value) ? value : null
}

/** Mémorise le choix de langue sur l'appareil (un an). */
export function writeLocaleCookie(locale: Locale) {
  document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=31536000; samesite=lax`
}

/** Oublie le choix de langue : la langue du navigateur reprend la main. */
export function clearLocaleCookie() {
  document.cookie = `${LOCALE_COOKIE}=; path=/; max-age=0; samesite=lax`
}
