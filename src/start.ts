// Traitements communs à toutes les requêtes que reçoit TanStack Start (pages,
// fonctions serveur, routes serveur). Les fichiers de l'app, eux, sont servis
// avant par srvx.
import { createCsrfMiddleware, createMiddleware, createStart } from '@tanstack/react-start'
import { isHostAllowed, parseHosts } from './server/hosts'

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

export const startInstance = createStart(() => ({ requestMiddleware: [hosts, csrf] }))
