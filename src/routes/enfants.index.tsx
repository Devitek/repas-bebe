import { createFileRoute } from '@tanstack/react-router'

// Mire de sélection de l'enfant (20a-d) : à écrire.
export const Route = createFileRoute('/enfants/')({
  validateSearch: (s: Record<string, unknown>): { redirect?: string; gerer?: boolean } => ({
    ...(typeof s.redirect === 'string' && s.redirect.startsWith('/') ? { redirect: s.redirect } : {}),
    ...(s.gerer === true || s.gerer === 'true' || s.gerer === 1 ? { gerer: true } : {}),
  }),
  component: () => null,
})
