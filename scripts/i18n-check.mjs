// Vérifie les catalogues de traduction (CI) :
// 1. `lingui extract` ne change rien (aucun texte oublié dans les catalogues) ;
// 2. chaque langue autre que le français traduit tous les messages.
import { execFileSync } from 'node:child_process'
import { readFileSync, readdirSync } from 'node:fs'

// Compare les catalogues avant / après extraction (indépendant de git : marche
// aussi avant le premier commit des catalogues).
const snapshot = () =>
  readdirSync('src/locales')
    .map((locale) => readFileSync(`src/locales/${locale}/messages.po`, 'utf8'))
    .join('\0')
const before = snapshot()
execFileSync('pnpm', ['exec', 'lingui', 'extract', '--clean'], { stdio: 'ignore' })
const diff = before === snapshot() ? '' : execFileSync('git', ['diff', '--stat', '--', 'src/locales'], { encoding: 'utf8' })
if (before !== snapshot()) {
  console.error('Catalogues pas à jour : lance `pnpm i18n:extract` et commite src/locales.\n' + diff)
  process.exit(1)
}

let missing = 0
for (const locale of readdirSync('src/locales')) {
  if (locale === 'fr') continue
  const po = readFileSync(`src/locales/${locale}/messages.po`, 'utf8')
  // Une entrée = bloc séparé par une ligne vide ; msgstr vide = non traduit.
  for (const block of po.split(/\n\s*\n/)) {
    const id = block.match(/^msgid "(.*)"$/m)
    if (!id || id[1] === '') continue
    if (/^msgstr ""$/m.test(block) && !/^msgstr ""\n"/m.test(block)) {
      missing++
      console.error(`${locale} : pas de traduction pour « ${id[1]} »`)
    }
  }
}
if (missing) process.exit(1)
console.log('Catalogues à jour et complets.')
