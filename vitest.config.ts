import { configDefaults, defineConfig } from 'vitest/config'
import { lingui } from '@lingui/vite-plugin'

// Configuration propre aux tests : n'hérite pas de vite.config.ts (plugins
// TanStack Start inutiles pour tester la logique pure). Lingui : macros et
// catalogues, utilisés par la logique traduite.
export default defineConfig({
  plugins: [lingui({ macroTransform: true })],
  test: {
    include: ['src/**/*.test.ts', 'shared-data/**/*.test.mjs'],
    // Tests sur une vraie base : vitest.db.config.ts
    exclude: [...configDefaults.exclude, 'src/**/*.db.test.ts'],
    environment: 'node',
  },
})
