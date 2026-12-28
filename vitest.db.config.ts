import { defineConfig } from 'vitest/config'
import unit from './vitest.config.ts'

// Tests sur une vraie base PostgreSQL (`pnpm test:db`). La base est vidée : son
// adresse vient seulement de TEST_DATABASE_URL, jamais de DATABASE_URL ni de .env.
const url = process.env.TEST_DATABASE_URL
if (!url) {
  throw new Error(
    'TEST_DATABASE_URL manquant : indique une base PostgreSQL jetable, elle sera entièrement vidée (voir CONTRIBUTING.md).',
  )
}

export default defineConfig({
  plugins: unit.plugins,
  test: {
    include: ['src/**/*.db.test.ts'],
    environment: 'node',
    env: { DATABASE_URL: url },
    globalSetup: './src/test/db-migrate.ts',
    setupFiles: './src/test/db-clean.ts',
    // Cas rejoués plusieurs fois, processus lancés : lent sur une machine chargée
    testTimeout: 60_000,
    // Une seule base pour tous les fichiers
    fileParallelism: false,
  },
})
