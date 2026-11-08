import { createFileRoute, useRouter } from '@tanstack/react-router'
import { useState } from 'react'
import { scanBarcode, listProducts } from '../server/products'
import { BarcodeField, Button, LoadingLine, useToast } from '../components/ui'
import { useCamera } from '../components/scan/useCamera'
import { KnownCard, SavedCard } from '../components/scan/ResultCards'
import { NewCodeForm } from '../components/scan/NewCodeForm'
import type { KnownResult, SavedResult, UnknownResult } from '../components/scan/types'
import { digitsOnly, eanStatus, formatBarcode } from '../lib/ean'
import { isNetworkError } from '../lib/errors'

export const Route = createFileRoute('/scan')({
  loader: async () => ({ products: await listProducts() }),
  component: ScanPage,
})

type Result =
  | { kind: 'loading'; code: string }
  | { kind: 'known'; data: KnownResult }
  | { kind: 'new'; data: UnknownResult }
  | { kind: 'saved'; data: SavedResult }
  | null

const VIEW_ID = 'scanner-view'

function ScanPage() {
  const { products } = Route.useLoaderData()
  const router = useRouter()
  const toast = useToast()
  const [result, setResult] = useState<Result>(null)
  const [manual, setManual] = useState('')

  const lookup = async (code: string) => {
    setResult({ kind: 'loading', code })
    try {
      const res = await scanBarcode({ data: { code } })
      setResult(res.status === 'known' ? { kind: 'known', data: res } : { kind: 'new', data: res })
      if (res.status === 'known') void router.invalidate()
    } catch (e) {
      setResult(null)
      toast({
        kind: 'erreur',
        message: isNetworkError(e) ? 'Pas de connexion' : "Ce code n'a pas pu être lu",
        action: { label: 'Réessayer', onClick: () => void lookup(code) },
      })
    }
  }

  const camera = useCamera(VIEW_ID, (code) => void lookup(code))
  const cam = camera.state
  const camOn = cam === 'live' || cam === 'paused' || cam === 'starting'

  const next = () => {
    setResult(null)
    if (cam === 'paused') camera.resume()
    else document.querySelector<HTMLInputElement>('.manual input')?.focus()
  }

  const submitManual = () => {
    const code = digitsOnly(manual)
    if (code.length < 8 || eanStatus(code) === 'invalid') return
    setManual('')
    void lookup(code)
  }

  const showNextBar = result?.kind === 'known' || result?.kind === 'saved'

  return (
    <div className={`scan scan--${cam}${camOn ? ' scan--cam-on' : ''}`}>
      {!camOn && (
        <header className="scan__head">
          <h1 className="page__title">Scanner un pot</h1>
          {cam === 'idle' && <p className="scan__sub">Vise le code-barres, le pot est ajouté tout seul.</p>}
        </header>
      )}

      {cam === 'denied' ? (
        <div className="cam-denied" role="alert">
          <h2 className="cam-denied__title">La caméra n'est pas accessible</h2>
          <p className="cam-denied__text">
            Le navigateur l'a refusée, ou la page n'est pas ouverte en <b>https://</b>. Tu peux autoriser la caméra
            dans les réglages du navigateur, ou taper le code-barres juste en dessous.
          </p>
          <div>
            <Button variant="secondary" size="sm" onClick={() => void camera.start()}>
              Réessayer
            </Button>
          </div>
        </div>
      ) : (
        <div className={`cam cam--${cam}${cam === 'idle' && result ? ' is-compact' : ''}`}>
          <div id={VIEW_ID} className="cam__video" />
          {cam === 'idle' && (
            <div className="cam__idle">
              <span className="cam__frame cam__frame--idle" aria-hidden="true" />
              <Button size="xl" onClick={() => void camera.start()} icon={<span className="cam__btn-icon" />}>
                Démarrer la caméra
              </Button>
            </div>
          )}
          {(cam === 'live' || cam === 'starting') && (
            <>
              <span className="cam__frame cam__frame--live" aria-hidden="true">
                <span className="cam__laser" />
              </span>
              <span className="cam__hint" role="status">
                {cam === 'starting' ? 'Démarrage de la caméra…' : 'Place le code-barres dans le cadre'}
              </span>
            </>
          )}
          {cam === 'paused' && (
            <>
              <span className="cam__frame cam__frame--paused" aria-hidden="true" />
              <span className="cam__tag">en pause · image figée</span>
            </>
          )}
        </div>
      )}

      <div className="scan__results">
        {result?.kind === 'loading' && (
          <div className="result-card">
            <div className="newcode__titles">
              <span className="newcode__eyebrow">Code-barres lu</span>
              <span className="newcode__code">{formatBarcode(result.code)}</span>
            </div>
            <LoadingLine>Recherche sur Open Food Facts…</LoadingLine>
          </div>
        )}
        {result?.kind === 'known' && <KnownCard key={result.data.product.id + ':' + result.data.product.stock} result={result.data} />}
        {result?.kind === 'new' && (
          <NewCodeForm
            key={result.data.barcode}
            result={result.data}
            products={products}
            onSkip={next}
            onSaved={(saved) => {
              setResult({ kind: 'saved', data: saved })
              toast({ kind: 'succes', message: '✓ Ajouté — tu peux scanner le suivant' })
              void router.invalidate()
            }}
          />
        )}
        {result?.kind === 'saved' && <SavedCard saved={result.data} />}
      </div>

      {result?.kind !== 'new' && (
        <form
          className={`manual${cam === 'denied' ? ' manual--focus' : ''}`}
          onSubmit={(e) => {
            e.preventDefault()
            submitManual()
          }}
        >
          <span className="scan-label">…ou taper le code-barres</span>
          <div className="manual__row">
            <BarcodeField
              value={manual}
              onChange={setManual}
              label="Code-barres"
              hideLabel
              highlight={cam === 'denied'}
              autoFocus={cam === 'denied'}
            />
            <Button
              type="submit"
              variant="dark"
              className="manual__ok"
              disabled={digitsOnly(manual).length < 8 || eanStatus(manual) === 'invalid'}
            >
              OK
            </Button>
          </div>
        </form>
      )}

      {(camOn || showNextBar) && result?.kind !== 'new' && result?.kind !== 'loading' && (
        <div className="scan-actions">
          {camOn && (
            <Button variant="secondary" size="xl" className="scan-actions__stop" onClick={() => void camera.stop()}>
              Arrêter
            </Button>
          )}
          {showNextBar && (
            <Button size="xl" className="scan-actions__next" onClick={next}>
              Scanner le pot suivant
            </Button>
          )}
        </div>
      )}
    </div>
  )
}
