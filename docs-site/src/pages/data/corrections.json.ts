import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

// Base partagée des corrections, publiée telle quelle depuis
// shared-data/corrections.json (validée par la CI du dépôt).
export const prerender = true

export function GET() {
  const file = fileURLToPath(new URL('../../../../shared-data/corrections.json', import.meta.url))
  return new Response(readFileSync(file, 'utf8'), {
    headers: { 'content-type': 'application/json; charset=utf-8' },
  })
}
