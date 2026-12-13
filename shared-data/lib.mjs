// Base partagée des corrections Open Food Facts — format, validation et
// application d'une proposition (issue GitHub). JavaScript sans dépendance :
// utilisé par l'app, les tests et l'action GitHub.
//
// Une entrée par produit : ses codes-barres (pot unitaire, pack…) et
// UNIQUEMENT les champs qu'Open Food Facts a de faux ou de manquant.

export const CATEGORIES = ['vege', 'poisson', 'boeuf', 'veau', 'agneau', 'poulet', 'dinde', 'porc', 'canard', 'autre']
export const SLOTS = ['midi', 'soir']
const FIELDS = ['name', 'brand', 'category', 'slot', 'unitSize', 'minAgeMonths']

export function isValidEan(code) {
  if (typeof code !== 'string' || !/^(\d{8}|\d{13})$/.test(code)) return false
  const body = code.slice(0, -1)
  let sum = 0
  for (let i = 0; i < body.length; i++) {
    const n = Number(body[body.length - 1 - i])
    sum += i % 2 === 0 ? n * 3 : n
  }
  return (10 - (sum % 10)) % 10 === Number(code.at(-1))
}

/** Liste des erreurs (vide = fichier valide). */
export function validate(data) {
  const errors = []
  if (!data || data.version !== 1) errors.push('version doit valoir 1')
  if (!Array.isArray(data?.products)) return [...errors, 'products doit être une liste']
  const seen = new Map()
  data.products.forEach((p, i) => {
    const at = `products[${i}]`
    if (!Array.isArray(p.codes) || p.codes.length === 0) errors.push(`${at} : au moins un code-barres`)
    for (const c of p.codes ?? []) {
      if (!isValidEan(c.code)) errors.push(`${at} : code invalide ${c.code}`)
      if (!Number.isInteger(c.units) || c.units < 1 || c.units > 12) errors.push(`${at} : units 1 à 12 pour ${c.code}`)
      if (seen.has(c.code)) errors.push(`${at} : ${c.code} déjà présent dans products[${seen.get(c.code)}]`)
      seen.set(c.code, i)
    }
    for (const k of Object.keys(p)) if (k !== 'codes' && !FIELDS.includes(k)) errors.push(`${at} : champ inconnu « ${k} »`)
    if (p.category !== undefined && !CATEGORIES.includes(p.category)) errors.push(`${at} : catégorie inconnue ${p.category}`)
    if (p.slot !== undefined && !SLOTS.includes(p.slot)) errors.push(`${at} : créneau inconnu ${p.slot}`)
    if (p.slot === 'soir' && p.category !== undefined && p.category !== 'vege') errors.push(`${at} : un pot du soir est végétarien`)
    if (p.minAgeMonths !== undefined && !(Number.isInteger(p.minAgeMonths) && p.minAgeMonths >= 1 && p.minAgeMonths <= 48)) {
      errors.push(`${at} : minAgeMonths 1 à 48`)
    }
    for (const k of ['name', 'brand', 'unitSize']) {
      if (p[k] !== undefined && (typeof p[k] !== 'string' || !p[k].trim() || p[k].length > 120)) errors.push(`${at} : ${k} invalide`)
    }
    if (FIELDS.every((k) => p[k] === undefined) && (p.codes ?? []).length < 2 && (p.codes ?? []).every((c) => c.units === 1)) {
      errors.push(`${at} : aucune correction (ajoute un champ, un nombre de pots ou un second code)`)
    }
  })
  return errors
}

/** Index code-barres → { entry, units }. */
export function indexByCode(data) {
  const map = new Map()
  for (const p of data?.products ?? []) for (const c of p.codes ?? []) map.set(c.code, { entry: p, units: c.units })
  return map
}

// ---------- Proposition par issue (formulaire GitHub) ----------

// Le formulaire produit des sections « ### Libellé » ; « _No response_ »
// pour un champ vide.
function sections(body) {
  const out = {}
  const parts = body.replace(/\r/g, '').split(/^### /m).slice(1)
  for (const part of parts) {
    const nl = part.indexOf('\n')
    const label = part.slice(0, nl).trim()
    const value = part.slice(nl + 1).trim()
    out[label] = value === '_No response_' ? '' : value
  }
  return out
}

const LABELS = {
  codes: 'Codes-barres / Barcodes',
  name: 'Nom du produit / Product name',
  brand: 'Marque / Brand',
  category: 'Catégorie / Category',
  slot: 'Créneau / Meal slot',
  unitSize: 'Contenance d’un pot / Jar size',
  minAgeMonths: 'Âge recommandé (mois) / Recommended age (months)',
}

const CATEGORY_CHOICES = {
  'Végétarien / Vegetarian': 'vege',
  'Poisson / Fish': 'poisson',
  'Bœuf / Beef': 'boeuf',
  'Veau / Veal': 'veau',
  'Agneau / Lamb': 'agneau',
  'Poulet / Chicken': 'poulet',
  'Dinde / Turkey': 'dinde',
  'Porc, jambon / Pork, ham': 'porc',
  'Canard / Duck': 'canard',
  'Autre / Other': 'autre',
}
const SLOT_CHOICES = { 'Midi / Lunch': 'midi', 'Soir / Dinner': 'soir' }
const UNCHANGED = 'Ne pas corriger / Leave as is'

export const ISSUE_LABELS = LABELS
export const ISSUE_CATEGORY_CHOICES = CATEGORY_CHOICES
export const ISSUE_SLOT_CHOICES = SLOT_CHOICES

/** Lit une proposition depuis le corps de l'issue. Lève une erreur lisible. */
export function parseIssue(body) {
  const s = sections(body)
  const codes = (s[LABELS.codes] ?? '')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .map((line) => {
      const m = line.replace(/\s/g, '').match(/^(\d{8}|\d{13})(?:[x×*](\d{1,2}))?$/i)
      if (!m) throw new Error(`ligne de code-barres illisible : « ${line} » (attendu : 3288130510607 ou 3288131510606 x2)`)
      return { code: m[1], units: m[2] ? Number(m[2]) : 1 }
    })
  if (codes.length === 0) throw new Error('aucun code-barres')
  const entry = { codes }
  const text = (k) => (s[LABELS[k]] ?? '').trim()
  if (text('name')) entry.name = text('name')
  if (text('brand')) entry.brand = text('brand')
  if (text('unitSize')) entry.unitSize = text('unitSize')
  const age = text('minAgeMonths')
  if (age) {
    const m = age.match(/^(?:dès|des|from)?\s*(\d{1,2})\s*(?:mois|months?|m\+?)?$/i)
    if (!m || Number(m[1]) < 1 || Number(m[1]) > 48) throw new Error(`âge illisible : « ${age} » (attendu : 8, ou « dès 8 mois »)`)
    entry.minAgeMonths = Number(m[1])
  }
  const cat = text('category')
  if (cat && cat !== UNCHANGED) {
    if (!CATEGORY_CHOICES[cat]) throw new Error(`catégorie inconnue : ${cat}`)
    entry.category = CATEGORY_CHOICES[cat]
  }
  const slot = text('slot')
  if (slot && slot !== UNCHANGED) {
    if (!SLOT_CHOICES[slot]) throw new Error(`créneau inconnu : ${slot}`)
    entry.slot = SLOT_CHOICES[slot]
  }
  if (entry.slot === 'soir' && !entry.category) entry.category = 'vege'
  return entry
}

/**
 * Fusionne une proposition dans la base : les entrées qui partagent un code
 * avec elle sont réunies (codes ajoutés, champs proposés prioritaires).
 */
export function applyEntry(data, entry) {
  const codes = new Set(entry.codes.map((c) => c.code))
  const touched = data.products.filter((p) => p.codes.some((c) => codes.has(c.code)))
  const rest = data.products.filter((p) => !touched.includes(p))
  const merged = { codes: [] }
  for (const p of [...touched, entry]) {
    for (const k of FIELDS) if (p[k] !== undefined) merged[k] = p[k]
    for (const c of p.codes) {
      const i = merged.codes.findIndex((x) => x.code === c.code)
      if (i >= 0) merged.codes[i] = c
      else merged.codes.push(c)
    }
  }
  merged.codes.sort((a, b) => a.units - b.units || a.code.localeCompare(b.code))
  const products = [...rest, merged].sort((a, b) => a.codes[0].code.localeCompare(b.codes[0].code))
  return { ...data, products }
}

/** Sérialisation stable (diffs lisibles dans les PR). */
export function serialize(data) {
  const order = ['codes', ...FIELDS]
  const products = data.products.map((p) => Object.fromEntries(order.filter((k) => p[k] !== undefined).map((k) => [k, p[k]])))
  return `${JSON.stringify({ version: 1, products }, null, 2)}\n`
}
