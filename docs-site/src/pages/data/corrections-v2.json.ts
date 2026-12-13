import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

// Base partagée complète (version 2 : confirmations, instantané d'Open Food
// Facts), telle que dans le dépôt. Utilisée par l'explorateur.
export const prerender = true

export function GET() {
  const file = fileURLToPath(new URL('../../../../shared-data/corrections.json', import.meta.url))
  return new Response(readFileSync(file, 'utf8'), {
    headers: { 'content-type': 'application/json; charset=utf-8' },
  })
}
