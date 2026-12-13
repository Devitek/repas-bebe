// Distinction « pas de connexion » / « action refusée par le serveur ».
import type { I18n } from '@lingui/core'
import { t } from '@lingui/core/macro'

export function isNetworkError(e: unknown): boolean {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return true
  if (e instanceof TypeError) return /fetch|network|load failed/i.test(e.message)
  return false
}

// Les messages des erreurs serveur sont déjà traduits dans la langue de la
// requête (voir src/server/i18n-server.ts).
export function errorText(i18n: I18n, e: unknown): string {
  if (e instanceof Error && e.message) return e.message
  return t(i18n)`Une erreur est survenue.`
}
