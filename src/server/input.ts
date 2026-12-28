// Contrôle des données reçues par les fonctions serveur : les types TypeScript
// n'existent plus à l'exécution. Chaque fonction renvoie la valeur vérifiée, ou
// refuse la requête ; un nombre faux n'est jamais corrigé en silence.
import { t } from '@lingui/core/macro'
import { UserError } from './errors'
import { serverI18n } from './i18n-server'

/** Limites communes : celles de la base partagée et de l'interface. */
export const MAX_NAME = 120
export const MAX_STOCK = 9999
export const MAX_UNITS = 12

function refuse(): never {
  throw new UserError(t(serverI18n())`Donnée invalide`)
}

export function int(value: unknown, min: number, max: number): number {
  return typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max ? value : refuse()
}

/** Identifiant d'une ligne (entier PostgreSQL). */
export function id(value: unknown): number {
  return int(value, 1, 2_147_483_647)
}

export function bool(value: unknown): boolean {
  return typeof value === 'boolean' ? value : refuse()
}

/** Texte sans espaces autour ; il peut être vide. */
export function text(value: unknown, max: number): string {
  if (typeof value !== 'string') return refuse()
  const trimmed = value.trim()
  return trimmed.length <= max ? trimmed : refuse()
}

export function oneOf<T extends string>(value: unknown, allowed: readonly T[]): T {
  return allowed.find((a) => a === value) ?? refuse()
}

/** Jour qui existe, « AAAA-MM-JJ ». */
export function isoDate(value: unknown): string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return refuse()
  const date = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value) ? value : refuse()
}

/** Instant tel que l'app l'a envoyé (`toISOString`). */
export function isoInstant(value: unknown): string {
  if (typeof value !== 'string') return refuse()
  const date = new Date(value)
  return !Number.isNaN(date.getTime()) && date.toISOString() === value ? value : refuse()
}

export function list<T>(value: unknown, item: (v: any) => T, max = 500): T[] {
  return Array.isArray(value) && value.length <= max ? value.map((v) => item(v)) : refuse()
}

/** Valeur facultative : absente, elle le reste. */
export function optional<T>(value: unknown, check: (v: any) => T): T | undefined {
  return value === undefined ? undefined : check(value)
}

/** Valeur qui peut être vidée (null). */
export function nullable<T>(value: unknown, check: (v: any) => T): T | null {
  return value === null ? null : check(value)
}

/**
 * Photo d'un produit : elle est chargée par tous les téléphones du foyer, donc
 * seulement depuis Open Food Facts. Toute autre adresse est ignorée (null).
 */
export function imageUrl(value: unknown): string | null {
  if (typeof value !== 'string' || !URL.canParse(value)) return null
  const { protocol, hostname } = new URL(value)
  const off = hostname === 'openfoodfacts.org' || hostname.endsWith('.openfoodfacts.org')
  return protocol === 'https:' && off && value.length <= 500 ? value : null
}

/** Repas du jour déjà servis (inventaire, suppression d'un profil). */
export function servedInput(value: { midi: boolean; soir: boolean }): { midi: boolean; soir: boolean } {
  return { midi: bool(value?.midi), soir: bool(value?.soir) }
}
