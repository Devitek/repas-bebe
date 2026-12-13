import { describe, expect, it } from 'vitest'
import { ALL_HOME_MASK, adjustedCount, applyFrom, homeCount, homeDays, isHome, setHome, weekdayLunchesAway } from './planning'

describe('masque des repas à la maison', () => {
  it('14 repas, tous à la maison par défaut', () => {
    expect(homeCount(ALL_HOME_MASK)).toBe(14)
    expect(isHome(ALL_HOME_MASK, 6, 'soir')).toBe(true)
  })

  it('« Semaine nounou » : midis du lundi au vendredi dehors', () => {
    const nounou = weekdayLunchesAway()
    expect(homeCount(nounou)).toBe(9)
    expect(homeDays(nounou).midi).toEqual([false, false, false, false, false, true, true])
    expect(homeDays(nounou).soir.every(Boolean)).toBe(true)
  })

  it('ajustements : cases qui diffèrent du planning', () => {
    const nounou = weekdayLunchesAway()
    const wednesdayBack = setHome(nounou, 2, 'midi', true)
    expect(adjustedCount(wednesdayBack, nounou)).toBe(1)
    expect(adjustedCount(nounou, nounou)).toBe(0)
  })

  it('changer de planning en cours de semaine ne touche pas aux jours passés', () => {
    const nounou = weekdayLunchesAway()
    // Mercredi (jour 2) : passage à « Vacances » (tout à la maison)
    const mask = applyFrom(nounou, ALL_HOME_MASK, 2)
    expect(homeDays(mask).midi).toEqual([false, false, true, true, true, true, true])
    // Et les ajustements de ces jours-là sont effacés
    expect(adjustedCount(mask, ALL_HOME_MASK)).toBe(2)
  })
})
