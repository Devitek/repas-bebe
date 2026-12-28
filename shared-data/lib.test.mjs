import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { applyEntry, applyLot, indexByCode, lotReport, parseIssue, parseLot, serialize, snapshotFor, toV1, toV2, validate } from './lib.mjs'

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

describe('version 2', () => {
  const OFF = new Map([
    ['3000000000014', { product_name: '', brands: 'Acme Bébé', quantity: '200 g' }],
    ['3000000000021', { product_name: '', brands: 'Acme Bébé', quantity: '200 g' }],
    ['3000000000137', { product_name: 'Lasagnes bolognaise', brands: 'Globex Kids', quantity: '200 g' }],
  ])
  const base = () =>
    toV2(
      {
        version: 1,
        products: [{ codes: [{ code: '3000000000137', units: 1 }], category: 'boeuf', minAgeMonths: 12 }],
      },
      '2026-12-12',
    )

  it('valide et sérialise la v2, et la v1 publiée pour les apps', () => {
    const data = base()
    expect(validate(data)).toEqual([])
    expect(JSON.parse(serialize(data)).updated).toBe('2026-12-12')
    expect(toV1(data).products[0]).toEqual({ codes: [{ code: '3000000000137', units: 1 }], category: 'boeuf', minAgeMonths: 12 })
    expect(validate(toV1(data))).toEqual([])
    expect(validate({ version: 1, products: [{ ...data.products[0] }] })).toContain('products[0] : champ inconnu « confirmations »')
  })

  it("instantané : ce que disait Open Food Facts pour les champs corrigés", () => {
    const entry = {
      codes: [
        { code: '3000000000014', units: 1 },
        { code: '3000000000021', units: 2 },
      ],
      name: 'Poulet, petits pois et riz',
    }
    expect(snapshotFor(entry, OFF)).toEqual({ name: null, units: { '3000000000021': 1 }, separate: true })
  })

  it('lot : ajout, confirmation, conflit', () => {
    const lot = [
      { codes: [{ code: '3000000000014', units: 1 }, { code: '3000000000021', units: 2 }], name: 'Poulet, petits pois et riz' },
      { codes: [{ code: '3000000000137', units: 1 }], category: 'boeuf' },
    ]
    const first = applyLot(base(), lot, OFF)
    expect(first.report.added).toEqual(['Poulet, petits pois et riz'])
    expect(first.report.confirmed).toEqual(['3000000000137'])
    const lasagnes = first.data.products.find((p) => p.codes[0].code === '3000000000137')
    expect(lasagnes.confirmations).toBe(2)
    expect(validate(first.data)).toEqual([])

    const second = applyLot(first.data, [{ codes: [{ code: '3000000000137', units: 1 }], minAgeMonths: 15 }], OFF)
    expect(second.report.conflicts[0].conflicts).toEqual([{ field: 'minAgeMonths', current: 12, proposed: 15 }])
    expect(second.data.products.find((p) => p.codes[0].code === '3000000000137').minAgeMonths).toBe(12)
    expect(lotReport(second.report)).toContain('| `3000000000137` | `minAgeMonths` | `12` | `15` |')
  })

  it('le rapport montre les textes proposés tels quels, sans que GitHub les interprète', () => {
    const name = 'Purée @quelqu-un Closes #12 ![x](https://example.com/p.png) `code` a|b c\\|d\n# titre'
    const shown = "Purée @quelqu-un Closes #12 ![x](https://example.com/p.png) 'code' a|b c\\|d # titre"
    const report = {
      added: [name],
      confirmed: [name],
      completed: [`${name} : brand = "Acme"`],
      conflicts: [{ label: name, codes: [], conflicts: [{ field: 'name', current: 'Acme', proposed: name }] }],
    }
    const text = lotReport(report)
    expect(text).toContain(`**Ajoutés** (1) : \`${shown}\``)
    expect(text).toContain(`- \`${shown} : brand = "Acme"\``)
    // Hors du code, plus rien de ce qui a été proposé ; les barres d'un tableau sont échappées
    const outside = text.replace(/`[^`\n]*`/g, '')
    for (const part of ['@', '#', '![', 'Closes', 'titre', 'Purée']) expect(outside, part).not.toContain(part)
    const row = text.split('\n').find((l) => l.startsWith('| `Purée'))
    expect(row.split(/(?<!\\)\|/)).toHaveLength(6)
    expect(row).not.toMatch(/\\\\\|/)
  })

  it('lit un lot JSON et refuse un lot invalide', () => {
    expect(parseLot('```json\n{"corrections":[{"codes":[{"code":"3000000000137","units":1}],"minAgeMonths":15}]}\n```')).toHaveLength(1)
    expect(() => parseLot('pas du json')).toThrow(/JSON/)
    expect(() => parseLot('{"corrections":[{"codes":[{"code":"123","units":1}],"name":"x"}]}')).toThrow(/invalide/)
  })
})

describe('confirmations', () => {
  it("un lot qui ne fait qu'ajouter un champ complète sans confirmer", () => {
    const data = toV2({ version: 1, products: [{ codes: [{ code: '3000000000137', units: 1 }], category: 'boeuf' }] }, '2026-12-12')
    const r = applyLot(data, [{ codes: [{ code: '3000000000137', units: 1 }], minAgeMonths: 15 }])
    expect(r.report.completed).toHaveLength(1)
    expect(r.report.confirmed).toHaveLength(0)
    expect(r.data.products[0].confirmations).toBe(1)
    expect(r.data.products[0].minAgeMonths).toBe(15)
  })
})
