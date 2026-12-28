/** Message destiné à l'utilisateur, déjà traduit : le seul qui part tel quel au navigateur. */
export class UserError extends Error {}

/**
 * Exécute une fonction serveur. Une erreur imprévue (base, bug) est écrite dans
 * le journal, et le navigateur ne reçoit que le message générique.
 */
export async function hideInternalErrors<T>(run: () => T | Promise<T>, generic: () => string): Promise<T> {
  try {
    return await run()
  } catch (e) {
    // Redirections, « introuvable » et réponses du framework ne sont pas des Error
    if (e instanceof UserError || !(e instanceof Error)) throw e
    console.error('[serveur]', e)
    throw new Error(generic())
  }
}
