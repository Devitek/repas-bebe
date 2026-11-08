import { createFileRoute } from '@tanstack/react-router'
import { sql } from 'drizzle-orm'
import { db } from '../../db'

// Readiness : vérifie que la base répond (SELECT 1), 503 sinon.
export const Route = createFileRoute('/api/ready')({
  server: {
    handlers: {
      GET: async () => {
        try {
          await db.execute(sql`SELECT 1`)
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
