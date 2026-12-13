import { describe, expect, it } from 'vitest'
import { ageInMonths, ageLabel } from './child'
import { createI18n } from './i18n'

describe('âge de l’enfant', () => {
  it('compte les mois révolus', () => {
    expect(ageInMonths('2026-03-02', '2026-12-16')).toBe(9)
    expect(ageInMonths('2026-03-16', '2026-12-16')).toBe(9)
    expect(ageInMonths('2026-03-17', '2026-12-16')).toBe(8)
    expect(ageInMonths('2024-11-20', '2026-12-16')).toBe(24)
    expect(ageInMonths('2026-12-20', '2026-12-16')).toBe(0)
  })

  it('affiche les mois jusqu’à 2 ans, puis les années', () => {
    const fr = createI18n('fr')
    const en = createI18n('en')
    expect(ageLabel(fr, 9)).toBe('9 mois')
    expect(ageLabel(fr, 23)).toBe('23 mois')
    expect(ageLabel(fr, 25)).toBe('2 ans')
    expect(ageLabel(en, 1)).toBe('1 month')
    expect(ageLabel(en, 9)).toBe('9 months')
    expect(ageLabel(en, 37)).toBe('3 years')
  })
})
