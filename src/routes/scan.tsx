import { createFileRoute, useRouter } from '@tanstack/react-router'
import { useState } from 'react'
import { msg, plural } from '@lingui/core/macro'
import { Trans, useLingui } from '@lingui/react/macro'
import { scanBarcode, listProducts } from '../server/products'
import { BarcodeField, Button, LoadingLine, useToast } from '../components/ui'
import { RETRY_DELAY_MS, useCamera } from '../components/scan/useCamera'
import { CameraView } from '../components/scan/CameraView'
import { KnownCard, SavedCard } from '../components/scan/ResultCards'
import { NewCodeForm } from '../components/scan/NewCodeForm'
import type { KnownResult, SavedResult, UnknownResult } from '../components/scan/types'
import { canonicalEan, formatBarcode } from '../lib/ean'
import { errorText, isNetworkError } from '../lib/errors'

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
  const { t, i18n } = useLingui()
  const { products } = Route.useLoaderData()
  const router = useRouter()
  const toast = useToast()
  const [result, setResult] = useState<Result>(null)
  const [manual, setManual] = useState('')

  const lookup = async (code: string) => {
    // Déjà figée après une lecture ; pas après « Réessayer » ou une saisie
    camera.pause()
    setResult({ kind: 'loading', code })
    try {
      const res = await scanBarcode({ data: { code } })
      setResult(res.status === 'known' ? { kind: 'known', data: res } : { kind: 'new', data: res })
      if (res.status === 'known') void router.invalidate()
    } catch (e) {
      setResult(null)
      camera.resume(RETRY_DELAY_MS)
      toast({
        kind: 'erreur',
        message: isNetworkError(e) ? t`Pas de connexion` : errorText(i18n, e),
        action: { label: t`Réessayer`, onClick: () => void lookup(code) },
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
    const code = canonicalEan(manual)
    if (!code) return
    setManual('')
    void lookup(code)
  }

  const known = result?.kind === 'known' ? result.data : null
  const knownName = known?.product.name
  const added = known?.added ?? 0
  const stock = known?.product.stock ?? 0
  const addedText = i18n._(msg({ message: plural(added, { one: '# pot ajouté', other: '# pots ajoutés' }) }))
  const announcement = known ? t`${knownName} : ${addedText}, ${stock} en stock` : ''
  const showNextBar = result?.kind === 'known' || result?.kind === 'saved'

  return (
    <div className={`scan scan--${cam}${camOn ? ' scan--cam-on' : ''}`}>
      {!camOn && (
        <header className="scan__head">
          <h1 className="page__title">
            <Trans>Scanner un pot</Trans>
          </h1>
          {cam === 'idle' && (
            <p className="scan__sub">
              <Trans>Vise le code-barres, le pot est ajouté tout seul.</Trans>
            </p>
          )}
        </header>
      )}

      <CameraView viewId={VIEW_ID} state={cam} onStart={() => void camera.start()} compact={!!result} />

      {/* Lecteurs d'écran : toujours présent, sinon l'annonce peut être manquée */}
      <p className="sr-only" role="status">
        {announcement}
      </p>
      <div className="scan__results">
        {result?.kind === 'loading' && (
          <div className="result-card">
            <div className="newcode__titles">
              <span className="newcode__eyebrow">
                <Trans>Code-barres lu</Trans>
              </span>
              <span className="newcode__code">{formatBarcode(result.code)}</span>
            </div>
            <LoadingLine>
              <Trans>Recherche sur Open Food Facts…</Trans>
            </LoadingLine>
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
              toast({ kind: 'succes', message: t`✓ Ajouté — tu peux scanner le suivant` })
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
          <span className="scan-label">
            <Trans>…ou taper le code-barres</Trans>
          </span>
          <div className="manual__row">
            <BarcodeField
              value={manual}
              onChange={setManual}
              label={t`Code-barres`}
              hideLabel
              highlight={cam === 'denied'}
              autoFocus={cam === 'denied'}
            />
            <Button
              type="submit"
              variant="dark"
              className="manual__ok"
              disabled={!canonicalEan(manual)}
            >
              <Trans>OK</Trans>
            </Button>
          </div>
        </form>
      )}

      {(camOn || showNextBar) && result?.kind !== 'new' && result?.kind !== 'loading' && (
        <div className="scan-actions">
          {camOn && (
            <Button variant="secondary" size="xl" className="scan-actions__stop" onClick={() => void camera.stop()}>
              <Trans>Arrêter</Trans>
            </Button>
          )}
          {showNextBar && (
            <Button size="xl" className="scan-actions__next" onClick={next}>
              <Trans>Scanner le pot suivant</Trans>
            </Button>
          )}
        </div>
      )}
    </div>
  )
}
