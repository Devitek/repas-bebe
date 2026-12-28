#!/usr/bin/env node
// Outils de la base partagée.
//   node shared-data/cli.mjs validate
//   node shared-data/cli.mjs format
//   node shared-data/cli.mjs apply-issue <corps de l'issue> [rapport.md]   (affiche le titre de la PR ;
//     code 3 : lot en conflit avec la base, rien n'est écrit)
//   node shared-data/cli.mjs preview <corps de l'issue> <aperçu.md>   (rien n'est modifié)
//   node shared-data/cli.mjs publish <dossier>   (corrections.json v1 et corrections-v2.json)
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { applyEntry, applyLot, lotFromIssue, lotReport, parseIssue, parseLot, serialize, snapshotFor, toV1, validate } from './lib.mjs'
import { fetchOff } from './off.mjs'

const FILE = fileURLToPath(new URL('./corrections.json', import.meta.url))
const load = () => JSON.parse(readFileSync(FILE, 'utf8'))
const [cmd, arg, out] = process.argv.slice(2)
const fail = (errors) => {
  console.error(errors.map((e) => `- ${e}`).join('\n'))
  process.exit(1)
}
const today = () => new Date().toISOString().slice(0, 10)

// Fiches Open Food Facts des codes, une à une (OFF limite le débit). Un code
// illisible après plusieurs essais est laissé de côté (pas d'instantané).
async function readOff(codes) {
  const map = new Map()
  for (const code of codes) {
    for (let attempt = 0; attempt < 4; attempt++) {
      await new Promise((r) => setTimeout(r, 1500 * 2 ** attempt))
      try {
        map.set(code, await fetchOff(code))
        break
      } catch (e) {
        console.error(`${code} : ${e.message}`)
      }
    }
  }
  return map
}

// Section « ### Libellé » du formulaire d'issue
function section(body, label) {
  const parts = body.replace(/\r/g, '').split(/^### /m).slice(1)
  const part = parts.find((p) => p.slice(0, p.indexOf('\n')).trim() === label)
  return part ? part.slice(part.indexOf('\n') + 1).trim() : null
}
const LOT_LABEL = 'Lot de corrections / Corrections batch'

if (cmd === 'validate') {
  const data = load()
  const errors = validate(data)
  if (readFileSync(FILE, 'utf8') !== serialize(data)) errors.push('format non canonique : lance « node shared-data/cli.mjs format »')
  if (errors.length) fail(errors)
  console.log(`corrections.json valide (${data.products.length} produits)`)
} else if (cmd === 'format') {
  writeFileSync(FILE, serialize(load()))
} else if (cmd === 'apply-issue') {
  const body = readFileSync(arg, 'utf8')
  const data = load()
  const lotText = section(body, LOT_LABEL)
  let next
  let title
  let report = ''
  if (lotText) {
    // Lot envoyé depuis l'app : fusion code par code (confirmations, conflits)
    const entries = parseLot(lotText)
    title = `lot de ${entries.length} correction${entries.length > 1 ? 's' : ''}`
    const result = applyLot(data, entries, await readOff(entries.flatMap((e) => e.codes.map((c) => c.code))))
    next = result.data
    report = lotReport(result.report)
    // Conflits : rien n'est intégré, un mainteneur tranche (code de sortie 3)
    if (result.report.conflicts.length) {
      if (out) writeFileSync(out, report)
      console.log(title)
      process.exit(3)
    }
  } else {
    // Formulaire « Correction de produit » : la proposition prime (relue par un mainteneur)
    const entry = parseIssue(body)
    const codes = entry.codes.map((c) => c.code)
    title = `correction pour ${codes.join(', ')}`
    next = applyEntry(data, entry)
    const merged = next.products.find((p) => p.codes.some((c) => c.code === codes[0]))
    if (next.version === 2 && merged && !merged.off) {
      const off = snapshotFor(merged, await readOff(merged.codes.map((c) => c.code)))
      if (off) merged.off = off
    }
  }
  if (next.version === 2) next.updated = today()
  const errors = validate(next)
  if (errors.length) fail(errors)
  writeFileSync(FILE, serialize(next))
  if (out) writeFileSync(out, report)
  // Titre de la PR et du commit (« correction pour … » ou « lot de N corrections »)
  console.log(title)
} else if (cmd === 'preview') {
  // Aperçu, sans rien écrire ni interroger Open Food Facts : ce que l'intégration produirait
  const body = readFileSync(arg, 'utf8')
  const data = load()
  const lines = []
  try {
    const lot = lotFromIssue(body)
    if (lot) {
      const { report } = applyLot(data, lot)
      lines.push(`Lot lisible : **${lot.length}** correction${lot.length > 1 ? 's' : ''}. / Readable batch.`, '', lotReport(report))
    } else {
      const entry = parseIssue(body)
      const next = applyEntry(data, entry)
      const errors = validate(next)
      if (errors.length) throw new Error(errors.join('\n'))
      lines.push('Correction lisible. / Readable correction.', '', '```json', JSON.stringify(entry, null, 2), '```')
    }
    lines.push(
      '',
      "Pour l'intégrer, un mainteneur ajoute le label `correction-acceptée` : une pull request est préparée, et l'issue est fermée quand il la fusionne. / To apply it, a maintainer adds the `correction-acceptée` label: a pull request is prepared, and the issue is closed once they merge it.",
    )
  } catch (e) {
    lines.push(
      'Cette proposition ne peut pas être intégrée telle quelle. / This proposal cannot be applied as is:',
      '',
      ...String(e.message)
        .split('\n')
        .map((l) => `    ${l}`),
      '',
      "Modifie l'issue : l'aperçu sera refait. / Edit the issue: the preview will be refreshed.",
    )
  }
  writeFileSync(out, `${lines.join('\n')}\n`)
} else if (cmd === 'publish') {
  // Fichiers publiés par le site : v1 pour les apps, v2 pour l'explorateur
  const data = load()
  mkdirSync(arg, { recursive: true })
  writeFileSync(join(arg, 'corrections.json'), `${JSON.stringify(toV1(data))}\n`)
  writeFileSync(join(arg, 'corrections-v2.json'), `${JSON.stringify(data)}\n`)
  console.log(`publié dans ${arg}`)
} else {
  console.error('usage : cli.mjs validate | format | apply-issue <fichier> [rapport.md] | preview <fichier> <aperçu.md> | publish <dossier>')
  process.exit(2)
}
