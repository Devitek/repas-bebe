// Ce que l'app déduit d'une fiche Open Food Facts : nom, marque, nombre de
// pots, contenance, âge recommandé, catégorie et créneau devinés d'après le
// nom. JavaScript sans dépendance : utilisé par l'app (src/lib/suggest.ts),
// l'action GitHub de la base partagée et le build du site.

export const OFF_USER_AGENT = 'repas-bebe (+https://github.com/Devitek/repas-bebe)'
export const OFF_FIELDS = 'product_name,product_name_fr,brands,image_front_url,quantity,categories_tags'

export function normalize(s) {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/œ/g, 'oe')
}

// Mots-clés → catégorie (ordre = priorité). Insensible à la casse et aux accents.
const KEYWORDS = [
  [/\bcanards?\b/, 'canard'],
  [/\bpoulets?\b/, 'poulet'],
  [/\bdindes?\b|\bdindonneaux?\b/, 'dinde'],
  [/\bboeufs?\b/, 'boeuf'],
  [/\bveaux?\b/, 'veau'],
  [/\bporcs?\b|\bjambons?\b/, 'porc'],
  [/\bagneaux?\b/, 'agneau'],
  [/\bpoissons?\b|\bcolins?\b|\bsaumons?\b|\bcabillauds?\b|\bmerlus?\b|\blieu\b|\bthons?\b|\bsoles?\b|\bdorades?\b|\bmerlans?\b/, 'poisson'],
]

const SOIR = /\b(repas|menus?|d[iî]ners?|douceurs?)\s+(du\s+)?soir\b|\bdu\s+soir\b/

/**
 * Catégorie et créneau devinés d'après le nom ; `keyword` : mot reconnu
 * (null : rien reconnu, ou mention « du soir » si `evening`).
 */
export function guessFromName(name) {
  const n = normalize(name ?? '')
  if (SOIR.test(n)) return { category: 'vege', slot: 'soir', keyword: null, evening: true }
  for (const [re, category] of KEYWORDS) {
    const m = n.match(re)
    if (m) return { category, slot: 'midi', keyword: m[0], evening: false }
  }
  return { category: 'vege', slot: 'midi', keyword: null, evening: false }
}

// « N x Q unité » n'importe où dans la quantité OFF, y compris entre
// parenthèses : « 400 g (2 x 200 g) », « 380 g (2 x 190 g) », « 2x200g ».
const PACK = /(\d{1,2})\s*[x×*]\s*(\d+(?:[.,]\d+)?)\s*(g|kg|ml|cl|l)\b/

function clampUnits(n) {
  return Number.isFinite(n) && n >= 1 && n <= 12 ? n : 1
}

/** Nombre de pots d'un code d'après la quantité OFF (« 2 x 200 g », « 400 g (2 x 200 g) »). */
export function suggestUnits(quantity) {
  if (!quantity) return 1
  const q = quantity.toLowerCase()
  const pack = q.match(PACK)
  if (pack) return clampUnits(Number(pack[1]))
  const leading = q.match(/^\s*(\d{1,2})\s*[x×*]/)
  if (leading) return clampUnits(Number(leading[1]))
  const trailing = q.match(/[x×*]\s*(\d{1,2})\s*$/)
  if (trailing) return clampUnits(Number(trailing[1]))
  return 1
}

/** Contenance d'un pot (« 200 g ») ; pour un pack, celle de « N x Q », pas le total. */
export function unitSizeFrom(quantity) {
  if (!quantity) return null
  const q = quantity.toLowerCase()
  const pack = q.match(PACK)
  const m = pack ? [pack[0], pack[2], pack[3]] : q.match(/(\d+(?:[.,]\d+)?)\s*(g|kg|ml|cl|l)\b/)
  if (!m) return null
  const value = Number(m[1].replace(',', '.'))
  if (!Number.isFinite(value) || value <= 0) return null
  return `${m[1].replace('.', ',')} ${m[2]}`
}

function clampAge(n) {
  return Number.isInteger(n) && n >= 1 && n <= 48 ? n : null
}

/** Âge recommandé en mois : catégorie « en:from-8-months » ou « dès 8 mois » dans le nom. */
export function suggestMinAge(name, tags = []) {
  for (const tag of tags) {
    const m = tag.match(/^en:from-(\d{1,2})-months?$/)
    if (m) return clampAge(Number(m[1]))
  }
  const n = normalize(name ?? '')
  const m = n.match(/\b(?:des|a partir de|from)\s*(\d{1,2})\s*(?:mois|months?)\b/) ?? n.match(/\b(\d{1,2})\s*m\s*\+/)
  return m ? clampAge(Number(m[1])) : null
}

/**
 * Valeurs que l'app tire d'une fiche OFF (null : produit inconnu d'OFF, toutes
 * les valeurs sont alors absentes). Catégorie et créneau : devinés du nom.
 */
export function offValues(product) {
  const name = (product?.product_name_fr || product?.product_name || '').trim() || null
  const guess = guessFromName(name)
  return {
    name,
    brand: (product?.brands || '').trim() || null,
    category: guess.category,
    slot: guess.slot,
    unitSize: unitSizeFrom(product?.quantity),
    minAgeMonths: suggestMinAge(name, Array.isArray(product?.categories_tags) ? product.categories_tags : []),
    units: suggestUnits(product?.quantity),
  }
}

/**
 * Fiche OFF d'un code : produit, null s'il est inconnu. Lève une erreur si OFF
 * ne répond pas (à réessayer plus tard) ; OFF limite le débit : espacer les appels.
 */
export async function fetchOff(code, { timeoutMs = 8000 } = {}) {
  const res = await fetch(
    `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json?fields=${OFF_FIELDS}`,
    { headers: { 'User-Agent': OFF_USER_AGENT }, signal: AbortSignal.timeout(timeoutMs) },
  )
  if (res.status === 404) return null
  if (!res.ok) throw new Error(`Open Food Facts : HTTP ${res.status}`)
  const json = await res.json()
  return json.status === 1 && json.product ? json.product : null
}

/**
 * Contenance saisie à la main → forme canonique (« 200 g ») : « 200 », « 200g »,
 * « 0,2 kg », « 190 ml »… Unité par défaut : g. Vide → null ; illisible → undefined.
 */
export function normalizeUnitSize(input) {
  const s = String(input ?? '').trim().toLowerCase().replace(/\s+/g, ' ')
  if (!s) return null
  const m = s.match(/^(\d+(?:[.,]\d+)?)\s*(g|gr|kg|ml|cl|l)?$/)
  if (!m) return undefined
  const value = Number(m[1].replace(',', '.'))
  if (!Number.isFinite(value) || value <= 0 || value > 5000) return undefined
  const unit = m[2] === 'gr' || !m[2] ? 'g' : m[2]
  return `${m[1].replace('.', ',')} ${unit}`
}
