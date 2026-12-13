import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { toV1 } from '../../../../shared-data/lib.mjs'

// Base partagée publiée pour les apps : version 1 (sans confirmations ni
// instantané d'Open Food Facts). Les apps déjà installées refusent tout autre
// format : cette adresse doit rester en version 1.
export const prerender = true

export function GET() {
  const file = fileURLToPath(new URL('../../../../shared-data/corrections.json', import.meta.url))
  const data = JSON.parse(readFileSync(file, 'utf8'))
  return new Response(`${JSON.stringify(toV1(data))}\n`, {
    headers: { 'content-type': 'application/json; charset=utf-8' },
  })
}
