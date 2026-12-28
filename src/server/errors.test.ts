import { notFound, redirect } from '@tanstack/react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { UserError, hideInternalErrors } from './errors'

const run = (e: unknown) =>
  hideInternalErrors(
    () => {
      throw e
    },
    () => 'Une erreur est survenue.',
  ).catch((x: unknown) => x)

describe('hideInternalErrors', () => {
  const log = vi.spyOn(console, 'error').mockImplementation(() => {})
  afterEach(() => log.mockClear())

  it('renvoie le résultat', async () => {
    expect(await hideInternalErrors(() => 42, () => '')).toBe(42)
  })

  it("laisse passer les messages destinés à l'utilisateur", async () => {
    const e = new UserError('Le nom est obligatoire')
    expect(await run(e)).toBe(e)
    expect(log).not.toHaveBeenCalled()
  })

  it('laisse passer les redirections et les pages introuvables', async () => {
    for (const e of [redirect({ to: '/enfants' }), notFound(), new Response('non', { status: 403 })]) expect(await run(e)).toBe(e)
    expect(log).not.toHaveBeenCalled()
  })

  it('cache une erreur interne, et écrit sa cause dans le journal', async () => {
    const e = new Error('Failed query: select …', { cause: new Error('connexion refusée') })
    expect(await run(e)).toEqual(new Error('Une erreur est survenue.'))
    expect(log).toHaveBeenCalledWith('[serveur]', e)
  })
})
