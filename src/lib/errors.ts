// Distinction « pas de connexion » / « action refusée par le serveur ».

export function isNetworkError(e: unknown): boolean {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return true
  if (e instanceof TypeError) return /fetch|network|load failed/i.test(e.message)
  return false
}

export function errorText(e: unknown): string {
  if (e instanceof Error && e.message) return e.message
  return 'Une erreur est survenue.'
}
