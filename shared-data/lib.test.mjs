import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { applyEntry, indexByCode, parseIssue, serialize, validate } from './lib.mjs'

const file = readFileSync(new URL('./corrections.json', import.meta.url), 'utf8')

describe('corrections.json', () => {
  it('est valide et au format canonique', () => {
    const data = JSON.parse(file)
    expect(validate(data)).toEqual([])
    expect(serialize(data)).toBe(file)
  })
})

describe('validate', () => {
  it('refuse un code invalide, un doublon, un pot du soir non végétarien', () => {
    const errors = validate({
      version: 1,
      products: [
        { codes: [{ code: '3288130510609', units: 1 }], category: 'vege' },
        { codes: [{ code: '3288131500645', units: 1 }], category: 'canard', slot: 'soir' },
        { codes: [{ code: '3288131500645', units: 1 }], category: 'canard' },
      ],
    })
    expect(errors.join('\n')).toMatch(/code invalide 3288130510609/)
    expect(errors.join('\n')).toMatch(/pot du soir est végétarien/)
    expect(errors.join('\n')).toMatch(/déjà présent/)
  })
  it('refuse une entrée qui ne corrige rien', () => {
    expect(validate({ version: 1, products: [{ codes: [{ code: '3288131500645', units: 1 }] }] })).toHaveLength(1)
  })
})

// Corps tel que produit par le formulaire .github/ISSUE_TEMPLATE/correction.yml
const issue = (fields) =>
  Object.entries(fields)
    .map(([label, value]) => `### ${label}\n\n${value}`)
    .join('\n\n')

describe('parseIssue', () => {
  it('lit les codes, les nombres de pots et les champs choisis', () => {
    const entry = parseIssue(
      issue({
        'Codes-barres / Barcodes': '3288130510607\n3 288131 510606 x2',
        'Nom du produit / Product name': 'Pâtes bolognaises végétales',
        'Marque / Brand': '_No response_',
        'Catégorie / Category': 'Végétarien / Vegetarian',
        'Créneau / Meal slot': 'Midi / Lunch',
        'Contenance d’un pot / Jar size': '200 g',
      }),
    )
    expect(entry).toEqual({
      codes: [
        { code: '3288130510607', units: 1 },
        { code: '3288131510606', units: 2 },
      ],
      name: 'Pâtes bolognaises végétales',
      category: 'vege',
      slot: 'midi',
      unitSize: '200 g',
    })
  })
  it('« Ne pas corriger » laisse le champ de côté ; le soir implique végétarien', () => {
    const entry = parseIssue(
      issue({
        'Codes-barres / Barcodes': '3288131500553',
        'Catégorie / Category': 'Ne pas corriger / Leave as is',
        'Créneau / Meal slot': 'Soir / Dinner',
      }),
    )
    expect(entry).toEqual({ codes: [{ code: '3288131500553', units: 1 }], slot: 'soir', category: 'vege' })
  })
  it("lit l'âge recommandé (« 8 » ou « dès 8 mois »)", () => {
    const base = { 'Codes-barres / Barcodes': '3288131500553' }
    expect(parseIssue(issue({ ...base, 'Âge recommandé (mois) / Recommended age (months)': '8' })).minAgeMonths).toBe(8)
    expect(parseIssue(issue({ ...base, 'Âge recommandé (mois) / Recommended age (months)': 'dès 12 mois' })).minAgeMonths).toBe(12)
    expect(() => parseIssue(issue({ ...base, 'Âge recommandé (mois) / Recommended age (months)': 'bébé' }))).toThrow(/âge illisible/)
  })
  it('explique une ligne illisible', () => {
    expect(() => parseIssue(issue({ 'Codes-barres / Barcodes': 'pas un code' }))).toThrow(/illisible/)
  })
})

describe('applyEntry', () => {
  it('réunit le pot et le pack déjà présents séparément', () => {
    const data = {
      version: 1,
      products: [
        { codes: [{ code: '3288130510607', units: 1 }], name: 'Ancien nom' },
        { codes: [{ code: '3288131510606', units: 2 }], category: 'vege' },
      ],
    }
    const next = applyEntry(data, {
      codes: [
        { code: '3288130510607', units: 1 },
        { code: '3288131510606', units: 2 },
      ],
      name: 'Pâtes bolognaises végétales',
    })
    expect(next.products).toHaveLength(1)
    expect(next.products[0]).toMatchObject({ name: 'Pâtes bolognaises végétales', category: 'vege' })
    expect(indexByCode(next).get('3288131510606')?.units).toBe(2)
  })
})
