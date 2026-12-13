// Ce que dit Open Food Facts maintenant, pour chaque code de la base partagée.
// Lancé avant `astro build` : l'explorateur s'en sert pour marquer les
// corrections devenues inutiles (« No longer needed »). Résultat dans
// .cache/off-now.json (non versionné). Si Open Food Facts ne répond pas, le
// build continue sans ce marquage : ce script ne fait jamais échouer le build.
// OFF_CHECK=0 le désactive (builds de pull request).

import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { fetchOff, offValues } from '../../shared-data/off.mjs'

const DATA = fileURLToPath(new URL('../../shared-data/corrections.json', import.meta.url))
const CACHE_DIR = fileURLToPath(new URL('../.cache/', import.meta.url))
const OUT = `${CACHE_DIR}off-now.json`

const PAUSE_MS = 1100 // Open Food Facts limite le débit : au moins 1 s entre deux appels
const TRIES = 3 // essais par code (HTTP 429, 5xx, délai dépassé)
const BACKOFF_MS = [3000, 8000] // attente croissante avant les 2e et 3e essais
const BUDGET_MS = Number(process.env.OFF_CHECK_BUDGET_MS) || 4 * 60 * 1000 // délai global
const GIVE_UP_AFTER = 5 // codes en échec d'affilée : OFF ne répond pas, on arrête

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const log = (msg) => console.log(`[off-now] ${msg}`)

async function main() {
  if (process.env.OFF_CHECK === '0') {
    await rm(OUT, { force: true })
    log('OFF_CHECK=0 : contrôle Open Food Facts désactivé.')
    return
  }
  const data = JSON.parse(await readFile(DATA, 'utf8'))
  const codes = [...new Set(data.products.flatMap((p) => p.codes.map((c) => c.code)))]
  const started = Date.now()
  const deadline = started + BUDGET_MS
  const result = {}
  let failedInRow = 0
  let failed = 0
  let stopped = null

  for (const [i, code] of codes.entries()) {
    if (Date.now() > deadline) {
      stopped = 'délai global dépassé'
      break
    }
    if (failedInRow >= GIVE_UP_AFTER) {
      stopped = `${GIVE_UP_AFTER} échecs d'affilée`
      break
    }
    if (i > 0) await sleep(PAUSE_MS)
    let ok = false
    for (let attempt = 1; attempt <= TRIES; attempt++) {
      try {
        const product = await fetchOff(code, { timeoutMs: 10000 })
        result[code] = product ? offValues(product) : null
        ok = true
        break
      } catch (err) {
        const status = Number(String(err?.message).match(/HTTP (\d{3})/)?.[1])
        const retry = !status || status === 429 || status >= 500
        if (!retry || attempt === TRIES || Date.now() + BACKOFF_MS[attempt - 1] > deadline) break
        await sleep(BACKOFF_MS[attempt - 1])
      }
    }
    if (ok) failedInRow = 0
    else {
      failedInRow++
      failed++
    }
  }

  const checked = Object.keys(result).length
  const seconds = Math.round((Date.now() - started) / 1000)
  if (checked === 0) {
    await rm(OUT, { force: true })
    log(`Open Food Facts n'a pas répondu (${seconds} s) : le site se publie sans le marquage.`)
    return
  }
  await mkdir(CACHE_DIR, { recursive: true })
  await writeFile(
    OUT,
    `${JSON.stringify({ checkedAt: new Date().toISOString(), total: codes.length, codes: result }, null, 1)}\n`,
  )
  log(
    `${checked}/${codes.length} codes lus en ${seconds} s` +
      (failed ? `, ${failed} en échec` : '') +
      (stopped ? ` (arrêt : ${stopped})` : '') +
      '.',
  )
}

main().catch(async (err) => {
  await rm(OUT, { force: true }).catch(() => {})
  log(`contrôle ignoré : ${err?.message ?? err}`)
})
