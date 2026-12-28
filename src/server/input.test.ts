import { describe, expect, it, vi } from 'vitest'
import { UserError } from './errors'
import { bool, id, imageUrl, int, isoDate, isoInstant, list, nullable, oneOf, optional, text } from './input'

// La langue vient de la requête : il n'y en a pas ici
vi.mock('./i18n-server', async () => {
  const { createI18n } = await import('../lib/i18n')
  return { serverI18n: () => createI18n('fr') }
})

const refused = (run: () => unknown, label?: string) => {
  expect(run, label).toThrow(UserError)
  expect(run, label).toThrow('Donnée invalide')
}
const WRONG_TYPES = [undefined, null, NaN, Infinity, '1', {}, [], true]

describe('int et id', () => {
  it('acceptent les bornes, refusent au-delà', () => {
    expect([int(-5, -5, 5), int(0, -5, 5), int(5, -5, 5)]).toEqual([-5, 0, 5])
    expect([id(1), id(2_147_483_647)]).toEqual([1, 2_147_483_647])
    for (const v of [-6, 6, 1.5]) refused(() => int(v, -5, 5), String(v))
    for (const v of [0, -1, 2_147_483_648]) refused(() => id(v), String(v))
  })
  it('refusent un autre type', () => {
    for (const v of WRONG_TYPES) refused(() => int(v, -5, 5), String(v))
    for (const v of WRONG_TYPES) refused(() => id(v), String(v))
  })
})

describe('bool', () => {
  it("n'accepte que vrai ou faux", () => {
    expect([bool(true), bool(false)]).toEqual([true, false])
    for (const v of [undefined, null, NaN, 0, 'true']) refused(() => bool(v), String(v))
  })
})

describe('text', () => {
  it('enlève les espaces autour et limite la longueur', () => {
    expect(text('  Purée Acme ', 10)).toBe('Purée Acme')
    expect(text('   ', 10)).toBe('')
    refused(() => text('Purée Acme!', 10))
  })
  it('refuse un autre type', () => {
    for (const v of [undefined, null, NaN, 1, {}, ['a']]) refused(() => text(v, 10), String(v))
  })
})

describe('oneOf', () => {
  it("n'accepte que les valeurs de la liste", () => {
    expect(oneOf('soir', ['midi', 'soir'])).toBe('soir')
    for (const v of ['Soir', '', undefined, null, NaN, ['soir']]) refused(() => oneOf(v, ['midi', 'soir']), String(v))
  })
})

describe('isoDate et isoInstant', () => {
  it('acceptent un jour ou un instant qui existe', () => {
    expect(isoDate('2028-02-29')).toBe('2028-02-29')
    expect(isoInstant('2026-12-28T10:00:00.000Z')).toBe('2026-12-28T10:00:00.000Z')
  })
  it('refusent le reste', () => {
    for (const v of ['2026-02-29', '2026-13-01', '28/12/2026', '2026-12-28T10:00', '', undefined, null, NaN, 20261228])
      refused(() => isoDate(v), String(v))
    for (const v of ['2026-12-28', 'hier', '', undefined, null, NaN, 0]) refused(() => isoInstant(v), String(v))
  })
})

describe('list', () => {
  it('vérifie chaque élément et le nombre', () => {
    expect(list([1, 2], id, 2)).toEqual([1, 2])
    expect(list([], id)).toEqual([])
    refused(() => list([1, 2, 3], id, 2))
    refused(() => list([1, 'x'], id))
    refused(() => list(Array(501).fill(1), id))
    for (const v of [undefined, null, NaN, 'ab', { length: 1 }]) refused(() => list(v, id), String(v))
  })
})

describe('optional et nullable', () => {
  it('laissent passer absent ou vide, et vérifient le reste', () => {
    expect([optional(undefined, id), optional(3, id), nullable(null, id), nullable(3, id)]).toEqual([undefined, 3, null, 3])
    for (const v of [null, NaN]) refused(() => optional(v, id), String(v))
    for (const v of [undefined, NaN]) refused(() => nullable(v, id), String(v))
  })
})

describe('imageUrl', () => {
  it("n'accepte que les photos d'Open Food Facts, en HTTPS", () => {
    for (const v of ['https://images.openfoodfacts.org/a.jpg', 'https://openfoodfacts.org/a.jpg']) expect(imageUrl(v)).toBe(v)
  })
  it('ignore toute autre valeur', () => {
    const others = [
      'http://images.openfoodfacts.org/a.jpg',
      'https://openfoodfacts.org.autre.example/a.jpg',
      'https://autreopenfoodfacts.org/a.jpg',
      'https://openfoodfacts.org@autre.example/a.jpg',
      'javascript:alert(1)',
      `https://images.openfoodfacts.org/${'a'.repeat(500)}`,
      '',
      undefined,
      null,
      NaN,
    ]
    for (const v of others) expect(imageUrl(v), String(v)).toBeNull()
  })
})
