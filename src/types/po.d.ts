// Catalogues Lingui importés directement (compilés par @lingui/vite-plugin).
declare module '*.po' {
  import type { Messages } from '@lingui/core'
  export const messages: Messages
}
