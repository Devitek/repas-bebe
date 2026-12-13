import { defineConfig } from '@lingui/cli'
import { formatter } from '@lingui/format-po'

// Le français est la langue source : les textes du code sont en français et
// servent d'identifiants. Ajouter une langue : l'ajouter à `locales`, lancer
// `pnpm i18n:extract`, traduire src/locales/<langue>/messages.po, puis
// déclarer la langue dans src/lib/i18n.ts.
export default defineConfig({
  sourceLocale: 'fr',
  locales: ['fr', 'en'],
  fallbackLocales: { default: 'fr' },
  // Sans numéros de ligne : les catalogues ne changent pas à chaque édition
  // sans rapport (moins de conflits entre branches).
  format: formatter({ lineNumbers: false }),
  catalogs: [
    {
      path: 'src/locales/{locale}/messages',
      include: ['src'],
      exclude: ['**/*.test.ts', 'src/test/**'],
    },
  ],
})
