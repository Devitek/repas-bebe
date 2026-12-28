// Traitements communs à toutes les requêtes que reçoit TanStack Start (pages,
// fonctions serveur, routes serveur). Les fichiers de l'app, eux, sont servis
// avant par srvx.
import { createCsrfMiddleware, createMiddleware, createStart } from '@tanstack/react-start'
import { t } from '@lingui/core/macro'
import { hideInternalErrors } from './server/errors'
import { isHostAllowed, parseHosts } from './server/hosts'
import { serverI18n } from './server/i18n-server'

// En-têtes de sécurité. Pas de règle script-src : le rendu serveur insère des
// scripts dans la page. « same-origin » et non « no-referrer » : la protection
// `csrf` ci-dessous se sert de Referer quand le navigateur n'envoie rien d'autre.
const headers = createMiddleware().server(async ({ next }) => {
  const result = await next()
  const h = result.response.headers
  h.set('content-security-policy', "frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'")
  h.set('x-frame-options', 'DENY')
  h.set('x-content-type-options', 'nosniff')
  h.set('referrer-policy', 'same-origin')
  return result
})

const hosts = createMiddleware().server(({ request, next }) => {
  if (!isHostAllowed(request.url, parseHosts(process.env.ALLOWED_HOSTS))) {
    return new Response('Hôte non autorisé / Host not allowed', {
      status: 421,
      headers: { 'content-type': 'text/plain; charset=utf-8' },
    })
  }
  return next()
})

// Ne pas retirer : TanStack Start n'installe plus sa protection contre les
// requêtes d'autres sites dès que ce fichier existe.
const csrf = createCsrfMiddleware({ filter: (ctx) => ctx.handlerType === 'serverFn' })

// Fonctions serveur : les erreurs internes restent dans le journal
const errors = createMiddleware({ type: 'function' }).server(({ next }) =>
  hideInternalErrors(
    () => next(),
    () => t(serverI18n())`Une erreur est survenue.`,
  ),
)

export const startInstance = createStart(() => ({
  requestMiddleware: [headers, hosts, csrf],
  functionMiddleware: [errors],
}))
