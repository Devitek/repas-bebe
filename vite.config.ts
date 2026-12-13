import { defineConfig } from 'vite'
import { tanstackStart } from '@tanstack/react-start/plugin/vite'
import viteReact from '@vitejs/plugin-react'
import { lingui } from '@lingui/vite-plugin'

export default defineConfig({
  server: {
    port: 3000,
    host: true,
  },
  // lingui : compile les catalogues .po importés et transforme les macros
  plugins: [tanstackStart(), viteReact(), lingui({ macroTransform: true })],
})
