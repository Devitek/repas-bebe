// Point d'entrée du serveur, chargé une fois au démarrage.
import handler, { createServerEntry } from '@tanstack/react-start/server-entry'
import { parseHosts } from './server/hosts'

if (parseHosts(process.env.ALLOWED_HOSTS).length === 0) {
  console.warn(
    "[serveur] ALLOWED_HOSTS n'est pas défini : l'app répond sous n'importe quel nom. " +
      'Indique celui de ton instance, par exemple ALLOWED_HOSTS=repas.example.com.',
  )
}

export default {
  ...createServerEntry({ fetch: (request, opts) => handler.fetch(request, opts) }),
  // Lu par srvx, en octets : les requêtes de l'app font quelques Ko
  maxRequestBodySize: 1_000_000,
}
