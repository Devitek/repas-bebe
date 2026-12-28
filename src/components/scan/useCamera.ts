import { useCallback, useEffect, useRef, useState } from 'react'

export type CameraState = 'idle' | 'starting' | 'live' | 'paused' | 'denied'

type Scanner = {
  stop: () => Promise<void>
  clear: () => void
  pause: (shouldPauseVideo?: boolean) => void
  resume: () => void
}

// Éteint une caméra démarrée. Fonction async : si html5-qrcode refuse (il lève
// une erreur au lieu de rejeter sa promesse), elle est ignorée ici aussi.
async function shutDown(s: Scanner) {
  try {
    await s.stop()
    s.clear()
  } catch {
    /* déjà arrêtée */
  }
}

// Caméra (html5-qrcode) : dès qu'un code est lu, l'image se fige et le
// téléphone vibre ; la lecture ne reprend qu'avec resume() (« Scanner le pot
// suivant »), pour ne jamais compter deux fois le même pot.
export function useCamera(elementId: string, onCode: (code: string) => void) {
  const [state, setState] = useState<CameraState>('idle')
  const scanner = useRef<Scanner | null>(null)
  const stateRef = useRef<CameraState>('idle')
  const onCodeRef = useRef(onCode)
  onCodeRef.current = onCode
  // Numéro du démarrage en cours. html5-qrcode ne sait pas annuler un démarrage :
  // s'il a changé entre-temps (arrêt, page quittée), la caméra est éteinte dès
  // qu'elle s'allume.
  const run = useRef(0)
  // Démarrages et arrêts se suivent : deux caméras se gêneraient dans l'élément
  const queue = useRef<Promise<void>>(Promise.resolve())
  const resumeTimer = useRef<ReturnType<typeof setTimeout>>(undefined)

  const set = (s: CameraState) => {
    stateRef.current = s
    setState(s)
  }

  const start = useCallback(async () => {
    if (stateRef.current === 'live' || stateRef.current === 'starting') return
    // Caméra indisponible hors https:// (contexte non sécurisé)
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      set('denied')
      return
    }
    set('starting')
    const id = ++run.current
    const cancelled = () => id !== run.current
    const open = async () => {
      let s: Scanner | null = null
      try {
        const { Html5Qrcode, Html5QrcodeSupportedFormats } = await import('html5-qrcode')
        if (cancelled()) return
        const camera = new Html5Qrcode(elementId, {
          // Codes de produits seulement : pas d'étiquettes de lot ou d'expédition
          formatsToSupport: [
            Html5QrcodeSupportedFormats.EAN_13,
            Html5QrcodeSupportedFormats.EAN_8,
            Html5QrcodeSupportedFormats.UPC_A,
          ],
          verbose: false,
        })
        s = camera as unknown as Scanner
        await camera.start(
          { facingMode: 'environment' },
          { fps: 10 },
          (decoded) => {
            if (cancelled() || stateRef.current !== 'live') return
            pause()
            navigator.vibrate?.(30)
            onCodeRef.current(decoded)
          },
          () => {},
        )
        if (cancelled()) return await shutDown(s)
        scanner.current = s
        set('live')
      } catch {
        try {
          s?.clear()
        } catch {
          /* rien à nettoyer */
        }
        if (!cancelled()) set('denied')
      }
    }
    queue.current = queue.current.then(open)
    await queue.current
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [elementId])

  /** Éteint la caméra, ou annule son démarrage. */
  const release = useCallback(() => {
    run.current++
    clearTimeout(resumeTimer.current)
    const s = scanner.current
    scanner.current = null
    if (s) queue.current = queue.current.then(() => shutDown(s))
    return s ? queue.current : Promise.resolve()
  }, [])

  const stop = useCallback(async () => {
    const released = release()
    set('idle')
    await released
  }, [release])

  /** Fige la lecture (pendant une recherche) ; sans effet si elle l'est déjà. */
  const pause = useCallback(() => {
    clearTimeout(resumeTimer.current)
    if (stateRef.current !== 'live') return
    try {
      scanner.current?.pause(true)
    } catch {
      /* déjà en pause */
    }
    set('paused')
  }, [])

  /** Relance la lecture, éventuellement après un délai (annulé par pause et stop). */
  const resume = useCallback((delayMs = 0) => {
    clearTimeout(resumeTimer.current)
    if (delayMs > 0) {
      resumeTimer.current = setTimeout(() => resume(), delayMs)
      return
    }
    if (stateRef.current !== 'paused' || !scanner.current) return
    try {
      scanner.current.resume()
      set('live')
    } catch {
      set('idle')
    }
  }, [])

  // Arrêt de la caméra en quittant l'écran
  useEffect(() => () => void release(), [release])

  return { state, start, stop, pause, resume }
}

/**
 * Délai avant de relire après une recherche en échec : sans lui, le pot toujours
 * devant la caméra serait relu en boucle tant que le réseau manque.
 */
export const RETRY_DELAY_MS = 3000
