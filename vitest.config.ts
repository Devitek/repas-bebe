import { defineConfig } from 'vitest/config'

// Configuration propre aux tests : n'hérite pas de vite.config.ts (plugins
// TanStack Start inutiles pour tester la logique pure).
export default defineConfig({
  test: {
    include: ['src/**/*.test.ts', 'shared-data/**/*.test.mjs'],
    environment: 'node',
  },
})
