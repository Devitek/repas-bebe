import { describe, expect, it } from 'vitest'
import { canonicalEan, storedForms } from './ean'

describe('canonicalEan', () => {
  it('garde un EAN-8 ou un EAN-13 valide, sans ses espaces', () => {
    expect(canonicalEan('3000000000014')).toBe('3000000000014')
    expect(canonicalEan(' 3 000000 000014 ')).toBe('3000000000014')
    expect(canonicalEan('30000001')).toBe('30000001')
  })

  it('ajoute un 0 devant un UPC-A de 12 chiffres', () => {
    expect(canonicalEan('300000000014')).toBeNull() // clé fausse
    expect(canonicalEan('300000000001')).toBe('0300000000001')
    expect(canonicalEan('0300000000001')).toBe('0300000000001')
  })

  it('refuse le reste', () => {
    for (const text of ['3000000000015', '30000000000', '', 'LOT-3000000000014', 'pas un code', '３000000000014'])
      expect(canonicalEan(text), text).toBeNull()
  })
})

describe('storedForms', () => {
  it('retrouve un UPC-A enregistré avec ou sans son 0', () => {
    expect(storedForms('300000000001')).toEqual(['300000000001', '0300000000001'])
    expect(storedForms('0300000000001')).toEqual(['0300000000001', '300000000001'])
  })

  it('garde le texte lu pour un ancien code qui n’est pas un EAN', () => {
    expect(storedForms(' LOT-42 ')).toEqual(['LOT-42'])
    expect(storedForms('3000000000014')).toEqual(['3000000000014'])
  })
})
