import { createFileRoute } from '@tanstack/react-router'

// Liveness : 200 dès que le process sert, aucune dépendance externe.
export const Route = createFileRoute('/api/health')({
  server: {
    handlers: {
      GET: async () => Response.json({ status: 'ok' }),
    },
  },
})
