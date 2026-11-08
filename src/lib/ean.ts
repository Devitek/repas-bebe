// Codes-barres EAN-8 / EAN-13 : nettoyage, affichage groupé, validation.

export function digitsOnly(s: string): string {
  return s.replace(/\D/g, '')
}

// Groupage 1-6-6 comme sur l'étiquette (3 288130 510607), utilisé pendant
// la saisie. Les espaces ne sont jamais stockés.
export function formatTyping(code: string): string {
  const d = digitsOnly(code).slice(0, 13)
  if (d.length <= 1) return d
  if (d.length <= 7) return `${d.slice(0, 1)} ${d.slice(1)}`
  return `${d.slice(0, 1)} ${d.slice(1, 7)} ${d.slice(7)}`
}

// Affichage d'un code enregistré : 1-6-6 (EAN-13), 4-4 (EAN-8).
export function formatBarcode(code: string): string {
  const d = digitsOnly(code)
  if (d.length === 8) return `${d.slice(0, 4)} ${d.slice(4)}`
  return formatTyping(d)
}

function checkDigit(body: string): number {
  // Pondération 3/1 en partant de la droite du corps
  let sum = 0
  for (let i = 0; i < body.length; i++) {
    const n = Number(body[body.length - 1 - i])
    sum += i % 2 === 0 ? n * 3 : n
  }
  return (10 - (sum % 10)) % 10
}

export type EanStatus = 'empty' | 'incomplete' | 'valid' | 'invalid'

export function eanStatus(code: string): EanStatus {
  const d = digitsOnly(code)
  if (d.length === 0) return 'empty'
  if (d.length !== 8 && d.length !== 13) return d.length < 13 ? 'incomplete' : 'invalid'
  return checkDigit(d.slice(0, -1)) === Number(d.at(-1)) ? 'valid' : 'invalid'
}

export function isValidEan(code: string): boolean {
  return eanStatus(code) === 'valid'
}
