import { useCallback, useEffect, useRef, useState } from 'react'

export type CameraState = 'idle' | 'starting' | 'live' | 'paused' | 'denied'

type Scanner = {
  stop: () => Promise<void>
  clear: () => void
  pause: (shouldPauseVideo?: boolean) => void
  resume: () => void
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
    try {
      const { Html5Qrcode, Html5QrcodeSupportedFormats } = await import('html5-qrcode')
      const s = new Html5Qrcode(elementId, {
        // Codes de produits seulement : pas d'étiquettes de lot ou d'expédition
        formatsToSupport: [
          Html5QrcodeSupportedFormats.EAN_13,
          Html5QrcodeSupportedFormats.EAN_8,
          Html5QrcodeSupportedFormats.UPC_A,
        ],
        verbose: false,
      })
      scanner.current = s as unknown as Scanner
      await s.start(
        { facingMode: 'environment' },
        { fps: 10 },
        (decoded) => {
          if (stateRef.current !== 'live') return
          try {
            s.pause(true)
          } catch {
            /* déjà en pause */
          }
          set('paused')
          navigator.vibrate?.(30)
          onCodeRef.current(decoded)
        },
        () => {},
      )
      set('live')
    } catch {
      try {
        scanner.current?.clear()
      } catch {
        /* rien à nettoyer */
      }
      scanner.current = null
      set('denied')
    }
  }, [elementId])

  const stop = useCallback(async () => {
    const s = scanner.current
    scanner.current = null
    if (s) {
      try {
        await s.stop()
        s.clear()
      } catch {
        /* déjà arrêtée */
      }
    }
    set('idle')
  }, [])

  const resume = useCallback(() => {
    if (stateRef.current !== 'paused' || !scanner.current) return
    try {
      scanner.current.resume()
      set('live')
    } catch {
      set('idle')
    }
  }, [])

  // Arrêt de la caméra en quittant l'écran
  useEffect(
    () => () => {
      const s = scanner.current
      if (s) void s.stop().then(() => s.clear()).catch(() => {})
    },
    [],
  )

  return { state, start, stop, resume }
}
