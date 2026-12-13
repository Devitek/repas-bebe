#!/usr/bin/env node
// Outils de la base partagée.
//   node shared-data/cli.mjs validate
//   node shared-data/cli.mjs apply-issue <fichier contenant le corps de l'issue>
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { applyEntry, parseIssue, serialize, validate } from './lib.mjs'

const FILE = fileURLToPath(new URL('./corrections.json', import.meta.url))
const load = () => JSON.parse(readFileSync(FILE, 'utf8'))
const [cmd, arg] = process.argv.slice(2)

if (cmd === 'validate') {
  const data = load()
  const errors = validate(data)
  if (readFileSync(FILE, 'utf8') !== serialize(data)) errors.push('format non canonique : lance « node shared-data/cli.mjs format »')
  if (errors.length) {
    console.error(errors.map((e) => `- ${e}`).join('\n'))
    process.exit(1)
  }
  console.log(`corrections.json valide (${data.products.length} produits)`)
} else if (cmd === 'format') {
  writeFileSync(FILE, serialize(load()))
} else if (cmd === 'apply-issue') {
  const entry = parseIssue(readFileSync(arg, 'utf8'))
  const next = applyEntry(load(), entry)
  const errors = validate(next)
  if (errors.length) {
    console.error(errors.map((e) => `- ${e}`).join('\n'))
    process.exit(1)
  }
  writeFileSync(FILE, serialize(next))
  console.log(entry.codes.map((c) => c.code).join(', '))
} else {
  console.error('usage : cli.mjs validate | format | apply-issue <fichier>')
  process.exit(2)
}
