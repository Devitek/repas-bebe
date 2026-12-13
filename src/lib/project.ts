// Liens du projet open source.
export const REPO_URL = 'https://github.com/Devitek/repas-bebe'
export const DOCS_URL = 'https://devitek.github.io/repas-bebe/'

type CorrectionDraft = {
  codes: { code: string; units: number }[]
  name?: string | null
  brand?: string | null
  unitSize?: string | null
  minAgeMonths?: number | null
}

// Formulaire d'issue « Correction de produit » prérempli (les champs texte
// se préremplissent par leur identifiant ; catégorie et créneau se
// choisissent dans le formulaire).
export function correctionIssueUrl(p: CorrectionDraft): string {
  const params = new URLSearchParams({
    template: 'correction.yml',
    title: `Correction : ${p.name ?? p.codes[0]?.code ?? ''}`.trim(),
    codes: p.codes.map((c) => (c.units > 1 ? `${c.code} x${c.units}` : c.code)).join('\n'),
  })
  if (p.name) params.set('name', p.name)
  if (p.brand) params.set('brand', p.brand)
  if (p.unitSize) params.set('unit_size', p.unitSize)
  if (p.minAgeMonths) params.set('min_age', String(p.minAgeMonths))
  return `${REPO_URL}/issues/new?${params}`
}
