// Comportements communs aux feuilles et à la photo en grand : tabulation,
// retour du focus, défilement de la page derrière.
import { useEffect, useState } from 'react'

const FOCUSABLE =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

/** Garde la tabulation dans `panel` (à appeler sur `keydown`). */
export function keepTabInside(e: KeyboardEvent, panel: HTMLElement) {
  if (e.key !== 'Tab') return
  const active = document.activeElement
  // Une autre fenêtre est passée devant : c'est à elle de garder le focus
  const other = active?.closest('[role="dialog"]')
  if (other && !panel.contains(active) && !other.contains(panel)) return
  const items = [...panel.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => {
    if (el.getClientRects().length === 0) return false
    // Boutons radio natifs : Tab ne s'arrête que sur celui qui est coché
    if (!(el instanceof HTMLInputElement) || el.type !== 'radio' || el.checked) return true
    return !panel.querySelector(`input[type="radio"][name="${CSS.escape(el.name)}"]:checked`)
  })
  const first = items[0]
  const last = items[items.length - 1]
  if (!first) {
    e.preventDefault()
    return
  }
  const outside = !panel.contains(active) || active === panel
  if (e.shiftKey ? outside || active === first : !panel.contains(active) || active === last) {
    e.preventDefault()
    ;(e.shiftKey ? last : first).focus()
  }
}

export type Origin = { element: HTMLElement | null; before?: Origin }
const origins = new WeakMap<Element, Origin>()

/**
 * À l'ouverture : où rendre le focus ensuite. Depuis une autre feuille, qui aura
 * peut-être disparu, retient aussi l'origine de celle-ci (voir setOrigin).
 */
export function currentOrigin(): Origin {
  const element = document.activeElement as HTMLElement | null
  // Le bouton touché a pu disparaître avec le contenu de sa feuille : le focus est
  // alors sur la page, mais la feuille est encore là, le temps de se fermer
  const lost = !element || element === document.body
  const dialog = lost ? [...document.querySelectorAll('[role="dialog"]')].pop() : element.closest('[role="dialog"]')
  return { element, before: dialog ? origins.get(dialog) : undefined }
}

export function setOrigin(panel: Element, origin: Origin) {
  origins.set(panel, origin)
}

/** À la fermeture : rend le focus, sauf s'il est déjà ailleurs (autre feuille, autre case touchée). */
export function giveFocusBack(panel: Element | null, origin: Origin | null) {
  const active = document.activeElement
  if (active && active !== document.body && !panel?.contains(active)) return
  let o: Origin | null | undefined = origin
  while (o && !(o.element?.isConnected && o.element !== document.body)) o = o.before
  o?.element?.focus()
}

let locks = 0
let overflowBefore = ''

/** Bloque le défilement de la page ; renvoie de quoi le rétablir. Plusieurs feuilles peuvent se suivre. */
export function lockScroll(): () => void {
  if (locks++ === 0) {
    overflowBefore = document.body.style.overflow
    document.body.style.overflow = 'hidden'
  }
  return () => {
    if (--locks === 0) document.body.style.overflow = overflowBefore
  }
}

const WIDE = '(min-width: 900px)'

/** Largeur « ordinateur » (même seuil que le CSS), suivie si la fenêtre change. */
export function useWideScreen(): boolean {
  const [wide, setWide] = useState(() => typeof window !== 'undefined' && window.matchMedia(WIDE).matches)
  useEffect(() => {
    const query = window.matchMedia(WIDE)
    const update = () => setWide(query.matches)
    update()
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])
  return wide
}
