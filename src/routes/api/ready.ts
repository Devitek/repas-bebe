import { createFileRoute } from '@tanstack/react-router'
import { pingDb } from '../../db'

// Readiness : vérifie que la base répond (SELECT 1), 503 sinon.
export const Route = createFileRoute('/api/ready')({
  server: {
    handlers: {
      GET: async () => {
        try {
          await pingDb()
          return Response.json({ status: 'ready' })
        } catch (err) {
          return Response.json(
            { status: 'unavailable', error: err instanceof Error ? err.message : 'db error' },
            { status: 503 },
          )
        }
      },
    },
  },
})
