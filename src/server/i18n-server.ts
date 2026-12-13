// Langue de la requête en cours, côté serveur : messages d'erreur des fonctions
// serveur, manifeste de l'app, rendu de la première page.
// Module serveur seulement : ne l'importer que depuis le corps des fonctions
// serveur, des routes serveur ou d'un createIsomorphicFn().server().
import { getCookie, getRequestHeader } from '@tanstack/react-start/server'
import { LOCALE_COOKIE, createI18n, pickLocale } from '../lib/i18n'
import type { Locale } from '../lib/i18n'

export function requestLocale(): Locale {
  return pickLocale(getCookie(LOCALE_COOKIE), getRequestHeader('accept-language'))
}

/** Instance Lingui dans la langue de la requête : `t(serverI18n())\`…\``. */
export function serverI18n() {
  return createI18n(requestLocale())
}
