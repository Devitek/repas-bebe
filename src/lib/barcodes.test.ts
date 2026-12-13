import { describe, expect, it } from 'vitest'
import { eanStatus, formatBarcode, formatTyping } from './ean'
import { normalizeUnitSize, suggestFromName, suggestMinAge, suggestUnits, unitSizeFrom } from './suggest'
import { findCandidates, findDuplicatePairs, isEanSibling, nameSimilarity } from './match'
import type { CodeRef } from './match'

describe('ean', () => {
  it('valide le chiffre de contrôle EAN-13 et EAN-8', () => {
    expect(eanStatus('3288130510607')).toBe('valid')
    expect(eanStatus('3288130510609')).toBe('invalid')
    expect(eanStatus('96385074')).toBe('valid')
    expect(eanStatus('328813')).toBe('incomplete')
    expect(eanStatus('')).toBe('empty')
  })
  it('groupe les chiffres comme sur l’étiquette', () => {
    expect(formatBarcode('3288130510607')).toBe('3 288130 510607')
    expect(formatBarcode('96385074')).toBe('9638 5074')
    expect(formatTyping('32881')).toBe('3 2881')
  })
})

describe('détection automatique', () => {
  it.each([
    ['Légumes Canard fermier de France', 'midi', 'canard'],
    ['Purée de carotte jambon', 'midi', 'porc'],
    ['Petits légumes pommes de terre lieu', 'midi', 'poisson'],
    ['Blédichef bœuf carottes', 'midi', 'boeuf'],
    ['Menus du soir légumes verts', 'soir', 'vege'],
    ['Mouliné de carotte quinoa', 'midi', 'vege'],
  ])('%s → %s / %s', (name, slot, category) => {
    const s = suggestFromName(name)
    expect([s.slot, s.category]).toEqual([slot, category])
  })

  it('déduit le nombre de pots et la contenance de la quantité', () => {
    expect(suggestUnits('2 x 200 g')).toBe(2)
    expect(suggestUnits('200 g x 2')).toBe(2)
    expect(suggestUnits('200 g')).toBe(1)
    expect(suggestUnits('24 x 200 g')).toBe(1) // garde-fou 1 à 12
    expect(unitSizeFrom('2 x 200 g')).toBe('200 g')
    expect(unitSizeFrom('pot')).toBeNull()
  })

  it("lit les packs écrits « total (N x Q) » (#38)", () => {
    expect(suggestUnits('400 g (2 x 200 g)')).toBe(2)
    expect(unitSizeFrom('400 g (2 x 200 g)')).toBe('200 g')
    expect(suggestUnits('380 g (2 x 190 g)')).toBe(2)
    expect(unitSizeFrom('380 g (2 x 190 g)')).toBe('190 g')
    expect(suggestUnits('3 x 200 g')).toBe(3)
    expect(suggestUnits('230g')).toBe(1)
    expect(unitSizeFrom('230g')).toBe('230 g')
    expect(unitSizeFrom('200 g x 2')).toBe('200 g')
  })
})

describe('rapprochements pot unitaire ⇄ pack', () => {
  const ref = (code: string, units: number, productId: number, productName: string, productBrand = 'Acme'): CodeRef => ({
    code,
    unitsPerPack: units,
    productId,
    productName,
    productBrand,
  })

  it('reconnaît deux codes voisins (un seul chiffre d’écart)', () => {
    expect(isEanSibling('3288130510607', '3288131510606')).toBe(true)
    expect(isEanSibling('3288130510607', '3041091677747')).toBe(false)
  })

  it('accepte « bolo végé » pour « bolognaises végétales »', () => {
    expect(nameSimilarity('Pâtes bolo végé', 'Pâtes bolognaises végétales')).toBe(1)
  })

  it('propose le pot unitaire quand on scanne son pack', () => {
    const c = findCandidates(
      { code: '3288131510606', name: 'Pâtes bolognaises végétales', brand: 'Acme' },
      [ref('3288130510607', 1, 1, 'Pâtes bolo végé')],
    )
    expect(c[0]?.productId).toBe(1)
    expect(c[0]?.via).toBe('ean')
  })

  it('ne rapproche pas deux produits voisins mais différents', () => {
    expect(
      findCandidates(
        { code: '3288131520865', name: 'Pâtes à la napolitaine', brand: 'Acme' },
        [ref('3288131520889', 2, 3, 'Écrasé de pomme de terre')],
      ),
    ).toHaveLength(0)
  })

  it('ne rapproche jamais deux protéines différentes ni deux marques', () => {
    expect(
      findCandidates({ code: '3288131500644', name: 'Légumes poulet', brand: 'Acme' }, [
        ref('3288131500645', 1, 4, 'Légumes canard'),
      ]),
    ).toHaveLength(0)
    expect(
      findCandidates({ code: '3041091677747', name: 'Pâtes bolognaises végétales', brand: 'Globex' }, [
        ref('3288131510606', 2, 7, 'Pâtes bolognaises végétales'),
      ]),
    ).toHaveLength(0)
  })

  it('liste les doublons déjà en base, le plus ancien conservé', () => {
    const pairs = findDuplicatePairs([
      ref('3288130510607', 1, 1, 'Pâtes bolo végé'),
      ref('3288131510606', 2, 2, 'Pâtes bolognaises végétales'),
    ])
    expect(pairs).toHaveLength(1)
    expect([pairs[0].keepId, pairs[0].dropId]).toEqual([1, 2])
  })
})

describe('suggestMinAge', () => {
  it("lit l'âge dans les catégories Open Food Facts", () => {
    expect(suggestMinAge('Purée', ['en:baby-foods', 'en:from-8-months'])).toBe(8)
    expect(suggestMinAge(null, ['en:from-18-months'])).toBe(18)
  })
  it("lit l'âge dans le nom", () => {
    expect(suggestMinAge('Carottes et pois dès 6 mois')).toBe(6)
    expect(suggestMinAge('Légumes à partir de 12 mois')).toBe(12)
    expect(suggestMinAge('Purée 8 m+')).toBe(8)
  })
  it('renvoie null sans âge', () => {
    expect(suggestMinAge('Jardinière de légumes', ['en:baby-foods'])).toBeNull()
    expect(suggestMinAge('Pot de 200 g')).toBeNull()
  })
})

describe('normalizeUnitSize', () => {
  it('met la contenance saisie en forme', () => {
    expect(normalizeUnitSize('200')).toBe('200 g')
    expect(normalizeUnitSize(' 200g ')).toBe('200 g')
    expect(normalizeUnitSize('190 ML')).toBe('190 ml')
    expect(normalizeUnitSize('0,2 kg')).toBe('0,2 kg')
    expect(normalizeUnitSize('250 gr')).toBe('250 g')
    expect(normalizeUnitSize('')).toBeNull()
    expect(normalizeUnitSize('deux pots')).toBeUndefined()
    expect(normalizeUnitSize('0 g')).toBeUndefined()
  })
})
