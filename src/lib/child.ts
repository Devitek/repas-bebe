// Profils enfants côté navigateur : enfant courant (cookie de session) et
// données gardées sur le téléphone (date de naissance, photo), jamais envoyées
// au serveur.
import { useEffect, useState } from 'react'
import type { I18n } from '@lingui/core'
import { msg, plural } from '@lingui/core/macro'
import type { MessageDescriptor } from '@lingui/core'
import type { Avatar } from '../db/schema'

/** Cookie de session de l'enfant choisi : la mire revient à la prochaine ouverture. */
export const CHILD_COOKIE = 'repas-enfant'

export type ChildInfo = { id: number; name: string; avatar: Avatar }

export function setCurrentChildCookie(id: number) {
  document.cookie = `${CHILD_COOKIE}=${id}; path=/; samesite=lax`
}

export function clearCurrentChildCookie() {
  document.cookie = `${CHILD_COOKIE}=; path=/; max-age=0; samesite=lax`
}

export const AVATAR_LABELS: Record<Avatar, MessageDescriptor> = {
  renard: msg`le renard`,
  ours: msg`l'ours`,
  lapin: msg`le lapin`,
  chat: msg`le chat`,
  hibou: msg`le hibou`,
  grenouille: msg`la grenouille`,
  baleine: msg`la baleine`,
  pingouin: msg`le pingouin`,
  fraise: msg`la fraise`,
  panda: msg`le panda`,
}

export function avatarUrl(avatar: Avatar): string {
  return `/avatars/${avatar}.svg`
}

// ---------- Données locales (téléphone) ----------

export type ChildLocal = { birthDate?: string; photo?: string }
type LocalStore = Record<string, ChildLocal>

const LOCAL_KEY = 'repas-enfants-local'
const LOCAL_EVENT = 'repas-enfants-local'

function readStore(): LocalStore {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_KEY) ?? '{}') as LocalStore
  } catch {
    return {}
  }
}

/** Écrit (ou efface, avec `undefined`) les données locales d'un enfant. */
export function writeChildLocal(id: number, patch: Partial<ChildLocal> | null) {
  const store = readStore()
  if (patch === null) delete store[id]
  else {
    const next = { ...store[id], ...patch }
    for (const k of Object.keys(next) as (keyof ChildLocal)[]) if (next[k] === undefined) delete next[k]
    store[id] = next
  }
  localStorage.setItem(LOCAL_KEY, JSON.stringify(store))
  window.dispatchEvent(new Event(LOCAL_EVENT))
}

/**
 * Données locales de tous les enfants. Vide au rendu serveur et au premier
 * rendu (pas d'écart d'hydratation), puis lu depuis le téléphone.
 */
export function useChildrenLocal(): LocalStore {
  const [store, setStore] = useState<LocalStore>({})
  useEffect(() => {
    const load = () => setStore(readStore())
    load()
    window.addEventListener(LOCAL_EVENT, load)
    window.addEventListener('storage', load)
    return () => {
      window.removeEventListener(LOCAL_EVENT, load)
      window.removeEventListener('storage', load)
    }
  }, [])
  return store
}

// ---------- Âge ----------

/** Âge en mois révolus à la date `today` (AAAA-MM-JJ). */
export function ageInMonths(birthDate: string, today: string): number {
  const [by, bm, bd] = birthDate.split('-').map(Number)
  const [ty, tm, td] = today.split('-').map(Number)
  return Math.max(0, (ty - by) * 12 + (tm - bm) - (td < bd ? 1 : 0))
}

/** « 9 mois », « 2 ans » (en mois jusqu'à 2 ans, puis en années). */
export function ageLabel(i18n: I18n, months: number): string {
  if (months < 24) return i18n._(msg({ message: plural(months, { one: '# mois', other: '# mois' }) }))
  const years = Math.floor(months / 12)
  return i18n._(msg({ message: plural(years, { one: '# an', other: '# ans' }) }))
}

/** Photo réduite (carré de 256 px, JPEG) pour tenir dans le stockage local. */
export async function resizePhoto(file: File, size = 256): Promise<string> {
  const bitmap = await createImageBitmap(file)
  const side = Math.min(bitmap.width, bitmap.height)
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')!
  ctx.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, size, size)
  return canvas.toDataURL('image/jpeg', 0.85)
}
