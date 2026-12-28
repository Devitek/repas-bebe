// Base partagée des corrections Open Food Facts — format, validation et
// application d'une proposition (issue GitHub). JavaScript sans dépendance :
// utilisé par l'app, les tests et l'action GitHub.
//
// Une entrée par produit : ses codes-barres (pot unitaire, pack…) et
// UNIQUEMENT les champs qu'Open Food Facts a de faux ou de manquant.
//
// Version 2 (source du dépôt) : chaque entrée ajoute `confirmations` (foyers
// qui ont envoyé la même correction) et `off`, ce que disait Open Food Facts
// quand la correction a été acceptée. Le site publie aussi une version 1
// (toV1) pour les apps, qui n'en ont pas besoin et refusent les champs inconnus.
import { offValues } from './off.mjs'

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
  const v2 = data?.version === 2
  if (!data || (data.version !== 1 && !v2)) errors.push('version doit valoir 1 ou 2')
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
    const extra = v2 ? ['confirmations', 'off'] : []
    for (const k of Object.keys(p)) {
      if (k !== 'codes' && !FIELDS.includes(k) && !extra.includes(k)) errors.push(`${at} : champ inconnu « ${k} »`)
    }
    if (v2 && !(Number.isInteger(p.confirmations) && p.confirmations >= 1)) errors.push(`${at} : confirmations ≥ 1`)
    if (v2 && p.off !== undefined && (typeof p.off !== 'object' || p.off === null || Array.isArray(p.off))) {
      errors.push(`${at} : off doit être un objet`)
    }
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
  // v2 : les confirmations et l'instantané d'OFF des entrées réunies sont gardés
  if (data.version === 2) {
    merged.confirmations = Math.max(1, ...touched.map((p) => p.confirmations ?? 1))
    const off = Object.assign({}, ...touched.map((p) => p.off ?? {}))
    if (Object.keys(off).length) merged.off = off
  }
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
  const v2 = data.version === 2
  const order = ['codes', ...FIELDS, ...(v2 ? ['confirmations', 'off'] : [])]
  const products = data.products.map((p) => Object.fromEntries(order.filter((k) => p[k] !== undefined).map((k) => [k, p[k]])))
  return `${JSON.stringify(v2 ? { version: 2, updated: data.updated, products } : { version: 1, products }, null, 2)}\n`
}

// ---------- Version 2 : confirmations, instantané d'Open Food Facts, lots ----------

/** Version 1 (pour les apps) : sans confirmations ni instantané. */
export function toV1(data) {
  return {
    version: 1,
    products: data.products.map((p) => Object.fromEntries(Object.entries(p).filter(([k]) => k === 'codes' || FIELDS.includes(k)))),
  }
}

/** Passe un fichier v1 en v2 (une confirmation, instantané à compléter). */
export function toV2(data, updated) {
  if (data.version === 2) return data
  return { version: 2, updated, products: data.products.map((p) => ({ ...p, confirmations: 1 })) }
}

/**
 * Ce que disait Open Food Facts pour une entrée : pour chaque champ corrigé, la
 * valeur que l'app en tirait (null : absente) ; `units` : pots par code d'après
 * OFF ; `separate` : les codes étaient des produits séparés. `offByCode` : fiche
 * OFF par code (null : inconnu) ; un code absent de la carte n'a pas été lu.
 */
export function snapshotFor(entry, offByCode) {
  const read = entry.codes.filter((c) => offByCode.has(c.code))
  if (read.length === 0) return undefined
  const first = read.map((c) => offByCode.get(c.code)).find(Boolean) ?? null
  const values = offValues(first)
  const off = {}
  for (const k of FIELDS) if (entry[k] !== undefined) off[k] = values[k] ?? null
  const units = {}
  for (const c of read) {
    const u = offValues(offByCode.get(c.code)).units
    if (u !== c.units) units[c.code] = u
  }
  if (Object.keys(units).length) off.units = units
  if (entry.codes.length > 1) off.separate = true
  return off
}

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)

/**
 * Fusionne un lot de corrections (envoyé depuis une app), code par code :
 * - produit absent : ajouté (1 confirmation, instantané d'OFF) ;
 * - mêmes valeurs : une confirmation de plus ;
 * - champ ou code nouveau sur un produit connu : ajouté ;
 * - valeur différente : conflit, la base garde sa valeur (un mainteneur tranche).
 * Renvoie la base et un rapport (pour la PR).
 */
export function applyLot(data, entries, offByCode = new Map()) {
  let products = [...data.products]
  const report = { added: [], confirmed: [], completed: [], conflicts: [] }
  for (const entry of entries) {
    const label = entry.name ?? entry.codes[0].code
    const i = products.findIndex((p) => p.codes.some((c) => entry.codes.some((e) => e.code === c.code)))
    if (i < 0) {
      const off = snapshotFor(entry, offByCode)
      products.push({ ...entry, confirmations: 1, ...(off ? { off } : {}) })
      report.added.push(label)
      continue
    }
    const current = products[i]
    const next = { ...current, codes: [...current.codes], off: current.off ? { ...current.off } : undefined }
    const conflicts = []
    const additions = []
    // Confirmation : au moins une valeur identique à la base, et aucun conflit
    let agreed = false
    for (const k of FIELDS) {
      if (entry[k] === undefined) continue
      if (same(current[k], entry[k])) agreed = true
      if (current[k] === undefined) {
        next[k] = entry[k]
        const snap = snapshotFor({ codes: entry.codes, [k]: entry[k] }, offByCode)
        if (snap && k in snap) next.off = { ...(next.off ?? {}), [k]: snap[k] }
        additions.push(`${k} = ${JSON.stringify(entry[k])}`)
      } else if (!same(current[k], entry[k])) {
        conflicts.push({ field: k, current: current[k], proposed: entry[k] })
      }
    }
    for (const c of entry.codes) {
      const known = next.codes.find((x) => x.code === c.code)
      if (!known) {
        next.codes.push(c)
        additions.push(`code ${c.code} (${c.units})`)
      } else if (known.units === c.units && (c.units > 1 || entry.codes.length > 1)) {
        agreed = true
      } else if (known.units !== c.units) {
        conflicts.push({ field: `units ${c.code}`, current: known.units, proposed: c.units })
      }
    }
    next.codes.sort((a, b) => a.units - b.units || a.code.localeCompare(b.code))
    if (next.off === undefined) delete next.off
    if (conflicts.length) {
      report.conflicts.push({ label, codes: current.codes.map((c) => c.code), conflicts })
    } else if (agreed) {
      next.confirmations = (current.confirmations ?? 1) + 1
      report.confirmed.push(label)
    }
    if (additions.length) report.completed.push(`${label} : ${additions.join(', ')}`)
    products[i] = next
  }
  products = products.sort((a, b) => a.codes[0].code.localeCompare(b.codes[0].code))
  return { data: { ...data, products }, report }
}

/** Lit un lot (JSON) envoyé depuis l'app ; lève une erreur lisible. */
export function parseLot(text) {
  let lot
  try {
    lot = JSON.parse(text.trim().replace(/^```(?:json)?\s*|\s*```$/g, ''))
  } catch {
    throw new Error('le lot n\'est pas un JSON lisible')
  }
  const entries = Array.isArray(lot) ? lot : lot?.corrections
  if (!Array.isArray(entries) || entries.length === 0) throw new Error('le lot ne contient aucune correction')
  const errors = validate({ version: 1, products: entries })
  if (errors.length) throw new Error(`lot invalide :\n${errors.join('\n')}`)
  return entries
}

/** Corps d'issue → lot (null : formulaire « une correction »). */
export function lotFromIssue(body) {
  const parts = body.replace(/\r/g, '').split(/^### /m).slice(1)
  const part = parts.find((p) => p.slice(0, p.indexOf('\n')).trim() === 'Lot de corrections / Corrections batch')
  return part ? parseLot(part.slice(part.indexOf('\n') + 1).trim()) : null
}

/**
 * Texte proposé par un inconnu, montré comme du code : GitHub n'y interprète ni
 * mention, ni mot-clé (« Closes #12 »), ni image, ni lien.
 */
const code = (text) => `\`${String(text).replace(/`/g, "'").replace(/\s+/g, ' ').trim()}\``
/** Le même dans un tableau, où une barre verticale couperait la cellule, même dans du code. */
const cell = (text) => code(text).replace(/\\*\|/g, '\\|')

/** Rapport d'un lot en Markdown (corps de la PR). */
export function lotReport(report) {
  const lines = []
  const list = (title, items) => {
    if (items.length) lines.push(`**${title}** (${items.length}) : ${items.map(code).join(' · ')}`, '')
  }
  list('Ajoutés', report.added)
  list('Confirmés', report.confirmed)
  if (report.completed.length) {
    lines.push(`**Complétés** (${report.completed.length}) : valeurs ajoutées à des produits déjà présents, à vérifier.`, '')
    for (const c of report.completed) lines.push(`- ${code(c)}`)
    lines.push('')
  }
  if (report.conflicts.length) {
    lines.push(
      `**Conflits** (${report.conflicts.length}) : le lot ne peut pas être intégré tant qu'ils ne sont pas tranchés (corriger la base ou le lot).`,
      '',
    )
    lines.push('| Produit | Champ | Base | Proposé |', '| --- | --- | --- | --- |')
    for (const c of report.conflicts) {
      for (const f of c.conflicts) {
        const cells = [c.label, f.field, JSON.stringify(f.current), JSON.stringify(f.proposed)]
        lines.push(`| ${cells.map(cell).join(' | ')} |`)
      }
    }
    lines.push('')
  }
  return lines.join('\n')
}
