import { normalize, suggestFromName } from './suggest'

// Rapprochement « même produit, autre code-barres » (pot unitaire ⇄ pack).
//
// Chez Babybio, le pot unitaire et le pack d'un même produit ont des EAN
// qui ne diffèrent que d'un seul chiffre (+ la clé de contrôle), ex. :
//   3288130510607 (pot unitaire)  ⇄  3288131510606 (pack de 2)
// On combine ce signal avec la proximité des noms pour éviter les faux
// positifs (deux packs différents peuvent aussi avoir des EAN voisins).

export type CodeRef = {
  code: string
  unitsPerPack: number
  productId: number
  productName: string
  productBrand: string | null
}

export type Candidate = {
  productId: number
  productName: string
  /** ean : codes voisins ; name : nom très proche ; shared : base partagée */
  via: 'ean' | 'name' | 'shared'
  siblingCode: string | null
  siblingUnits: number | null
  /** Diagnostic interne (journaux, tests) : jamais affiché tel quel, l'interface rédige son propre texte à partir de `via`. */
  reason: string
  score: number
}

// Même préfixe (pays + entreprise) et exactement un chiffre différent
// sur les 12 premiers (la clé de contrôle change forcément).
export function isEanSibling(a: string, b: string): boolean {
  if (!/^\d{13}$/.test(a) || !/^\d{13}$/.test(b) || a === b) return false
  if (a.slice(0, 6) !== b.slice(0, 6)) return false
  let diff = 0
  for (let i = 0; i < 12; i++) if (a[i] !== b[i]) diff++
  return diff === 1
}

const STOPWORDS = new Set([
  'de', 'du', 'des', 'la', 'le', 'les', 'et', 'au', 'aux', 'en', 'pour', 'avec',
  'bebe', 'bio', 'mois', 'pot', 'pots', 'petits', 'legumes',
])

// Mots déjà découpés, par nom : le tirage d'un menu compare les mêmes noms des
// milliers de fois. Vidé au-delà de quelques milliers de noms (mémoire bornée).
const MAX_REMEMBERED = 5000
const remembered = new Map<string, readonly string[]>()

function tokens(s: string | null | undefined): readonly string[] {
  const name = s ?? ''
  let words = remembered.get(name)
  if (!words) {
    words = normalize(name)
      .split(/[^a-z0-9]+/)
      .filter((t) => t.length >= 3 && !STOPWORDS.has(t) && !/^\d+$/.test(t))
    if (remembered.size >= MAX_REMEMBERED) remembered.clear()
    remembered.set(name, words)
  }
  return words
}

// Part des mots du nom le plus court retrouvés dans l'autre
// (préfixe accepté : « bolo » ≈ « bolognaises », « vege » ≈ « vegetales »).
export function nameSimilarity(a: string | null | undefined, b: string | null | undefined): number {
  const ta = tokens(a)
  const tb = tokens(b)
  if (ta.length === 0 || tb.length === 0) return 0
  const [short, long] = ta.length <= tb.length ? [ta, tb] : [tb, ta]
  const matched = short.filter((x) => long.some((y) => x.startsWith(y) || y.startsWith(x))).length
  return matched / short.length
}

function sameBrand(a: string | null | undefined, b: string | null | undefined): boolean {
  if (!a || !b) return true // marque inconnue d'un côté : on ne bloque pas
  const ta = normalize(a).split(/[^a-z0-9]+/).filter(Boolean)
  const tb = normalize(b).split(/[^a-z0-9]+/).filter(Boolean)
  return ta.some((t) => tb.includes(t))
}

function matchOne(
  code: string,
  name: string | null,
  brand: string | null,
  ref: CodeRef,
): Candidate | null {
  if (!sameBrand(brand, ref.productBrand)) return null
  // Garde-fou : deux noms qui désignent des protéines différentes
  // (canard ≠ poulet, jambon ≠ poisson…) ne sont jamais le même produit.
  const ga = suggestFromName(name)
  const gb = suggestFromName(ref.productName)
  if (ga.matched && gb.matched && ga.category !== gb.category) return null
  const sibling = isEanSibling(code, ref.code)
  const sim = nameSimilarity(name, ref.productName)

  if (sibling && (!name || sim >= 0.34)) {
    return {
      productId: ref.productId,
      productName: ref.productName,
      via: 'ean',
      siblingCode: ref.code,
      siblingUnits: ref.unitsPerPack,
      reason: `code-barres voisin de ${ref.code}${sim > 0 ? ' et nom proche' : ''}`,
      score: 2 + sim,
    }
  }
  if (!sibling && sim >= 0.75 && Math.min(tokens(name).length, tokens(ref.productName).length) >= 2) {
    return {
      productId: ref.productId,
      productName: ref.productName,
      via: 'name',
      siblingCode: ref.code,
      siblingUnits: ref.unitsPerPack,
      reason: 'nom très proche',
      score: sim,
    }
  }
  return null
}

// Produits existants qui sont probablement le même produit que le code scanné.
export function findCandidates(
  input: { code: string; name: string | null; brand: string | null },
  refs: CodeRef[],
): Candidate[] {
  const best = new Map<number, Candidate>()
  for (const ref of refs) {
    const c = matchOne(input.code, input.name, input.brand, ref)
    if (c && (best.get(c.productId)?.score ?? -1) < c.score) best.set(c.productId, c)
  }
  return [...best.values()].sort((a, b) => b.score - a.score)
}

// Doublons déjà en base : paires de produits distincts qui se ressemblent.
export type DuplicatePair = {
  keepId: number
  keepName: string
  keepCode: string
  dropId: number
  dropName: string
  dropCode: string
  via: 'ean' | 'name'
  reason: string
}

export function findDuplicatePairs(refs: CodeRef[]): DuplicatePair[] {
  const pairs = new Map<string, DuplicatePair>()
  for (const a of refs) {
    for (const b of refs) {
      if (a.productId >= b.productId) continue
      const c = matchOne(b.code, b.productName, b.productBrand, a)
      if (!c) continue
      const key = `${a.productId}-${b.productId}`
      if (!pairs.has(key) || c.via === 'ean') {
        pairs.set(key, {
          keepId: a.productId, // le plus ancien est conservé
          keepName: a.productName,
          keepCode: a.code,
          dropId: b.productId,
          dropName: b.productName,
          dropCode: b.code,
          via: c.via === 'ean' ? 'ean' : 'name',
          reason: c.via === 'ean' ? `codes-barres voisins (${a.code} ⇄ ${b.code})` : 'noms très proches',
        })
      }
    }
  }
  return [...pairs.values()]
}
