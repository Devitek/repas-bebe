import { createFileRoute } from '@tanstack/react-router'
import { t } from '@lingui/core/macro'
import base from '../server/manifest.base.json'
import { serverI18n } from '../server/i18n-server'

// Manifeste de l'app installable, dans la langue de la requête (cookie du
// choix manuel, sinon Accept-Language). Le reste vient de manifest.base.json.
export const Route = createFileRoute('/manifest.json')({
  server: {
    handlers: {
      GET: async () => {
        const i18n = serverI18n()
        const manifest = {
          ...base,
          lang: i18n.locale,
          description: t(i18n)`Le stock de petits pots et le menu de la semaine, midi et soir.`,
          shortcuts: [
            { ...base.shortcuts[0], name: t(i18n)`Scanner un pot`, short_name: t(i18n)`Scanner` },
            { ...base.shortcuts[1], name: t(i18n)`Stock` },
          ],
        }
        return new Response(JSON.stringify(manifest), {
          headers: {
            'content-type': 'application/manifest+json; charset=utf-8',
            // La langue dépend des en-têtes de la requête
            vary: 'Accept-Language, Cookie',
            'cache-control': 'no-cache',
          },
        })
      },
    },
  },
})
