import { createFileRoute } from '@tanstack/react-router'
import { useEffect, useRef, useState } from 'react'
import { scanBarcode, registerBarcode, listProducts, updateProduct } from '../server/products'
import type { ScanResult } from '../server/products'
import type { Category } from '../db/schema'
import { suggestFromName, suggestUnits } from '../lib/suggest'

export const Route = createFileRoute('/scan')({
  loader: async () => ({ products: await listProducts() }),
  component: ScanPage,
})

const CATEGORIES: { value: Category; label: string }[] = [
  { value: 'vege', label: 'Végétarien' },
  { value: 'boeuf', label: 'Bœuf' },
  { value: 'poulet', label: 'Poulet' },
  { value: 'dinde', label: 'Dinde' },
  { value: 'canard', label: 'Canard' },
  { value: 'veau', label: 'Veau' },
  { value: 'porc', label: 'Porc / Jambon' },
  { value: 'agneau', label: 'Agneau' },
  { value: 'poisson', label: 'Poisson' },
  { value: 'autre', label: 'Autre' },
]

function ScanPage() {
  const { products } = Route.useLoaderData()
  const [result, setResult] = useState<ScanResult | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [manualCode, setManualCode] = useState('')
  const [scanning, setScanning] = useState(false)
  const [paused, setPaused] = useState(false)
  const scannerRef = useRef<{
    stop: () => Promise<void>
    pause: () => void
    resume: () => void
  } | null>(null)
  const busyRef = useRef(false)

  const handleCode = async (code: string) => {
    if (busyRef.current) return
    busyRef.current = true
    // Pause immédiate : la caméra décode plusieurs frames par seconde,
    // sans ça un pot connu part en rafale (+1, +1, +1…).
    scannerRef.current?.pause()
    setPaused(true)
    try {
      const res = await scanBarcode({ data: { code } })
      setResult(res)
      if (res.status === 'known') {
        setMessage(`+${res.added} « ${res.product.name} » → stock : ${res.product.stock}`)
      } else {
        setMessage(null)
        await stopScanner()
      }
    } catch {
      // en cas d'erreur réseau, on laisse reprendre le scan
      scannerRef.current?.resume()
      setPaused(false)
    } finally {
      busyRef.current = false
    }
  }

  const scanNext = () => {
    setMessage(null)
    setResult(null)
    scannerRef.current?.resume()
    setPaused(false)
  }

  const startScanner = async () => {
    setScanning(true)
    const { Html5Qrcode, Html5QrcodeSupportedFormats } = await import('html5-qrcode')
    const scanner = new Html5Qrcode('scanner-view', {
      formatsToSupport: [
        Html5QrcodeSupportedFormats.EAN_13,
        Html5QrcodeSupportedFormats.EAN_8,
        Html5QrcodeSupportedFormats.UPC_A,
        Html5QrcodeSupportedFormats.CODE_128,
      ],
      verbose: false,
    })
    scannerRef.current = {
      stop: async () => {
        try {
          await scanner.stop()
          scanner.clear()
        } catch {}
      },
      pause: () => {
        try {
          scanner.pause(true)
        } catch {}
      },
      resume: () => {
        try {
          scanner.resume()
        } catch {}
      },
    }
    await scanner.start(
      { facingMode: 'environment' },
      { fps: 10, qrbox: { width: 280, height: 160 } },
      (decodedText) => void handleCode(decodedText),
      () => {},
    )
  }

  const stopScanner = async () => {
    await scannerRef.current?.stop()
    scannerRef.current = null
    setScanning(false)
    setPaused(false)
  }

  useEffect(() => {
    return () => {
      void scannerRef.current?.stop()
    }
  }, [])

  return (
    <div className="legacy-page">
      <h1>Scanner un pot</h1>

      <div className="card">
        <div id="scanner-view" />
        <div className="row" style={{ marginTop: '0.5rem' }}>
          {!scanning ? (
            <button onClick={startScanner}>📷 Démarrer la caméra</button>
          ) : (
            <>
              {paused && <button onClick={scanNext}>📷 Scanner le pot suivant</button>}
              <button className="secondary" onClick={stopScanner}>
                ⏹ Arrêter
              </button>
            </>
          )}
        </div>
        <form
          className="row"
          style={{ marginTop: '0.8rem' }}
          onSubmit={(e) => {
            e.preventDefault()
            if (manualCode.trim()) void handleCode(manualCode.trim())
          }}
        >
          <input
            placeholder="…ou saisir le code-barres"
            value={manualCode}
            onChange={(e) => setManualCode(e.target.value)}
            inputMode="numeric"
            style={{ flex: 1, minWidth: '180px' }}
          />
          <button type="submit" className="secondary">
            OK
          </button>
        </form>
      </div>

      {message && (
        <div className="card scan-result">
          <span className="success">✅ {message}</span>
        </div>
      )}

      {result?.status === 'known' && (
        <KnownProductCard key={result.product.id + ':' + result.product.stock} result={result} />
      )}

      {result?.status === 'unknown' && (
        <NewBarcodeForm
          key={result.barcode}
          result={result}
          products={products}
          onDone={(msg) => {
            setMessage(msg)
            setResult(null)
          }}
        />
      )}
    </div>
  )
}

// Après le scan d'un pot connu : classification actuelle, corrigeable en un clic
// (utile quand un pot « du soir » a été enregistré en midi : la mention n'existe
// que sur l'emballage, pas dans Open Food Facts).
function KnownProductCard({ result }: { result: Extract<ScanResult, { status: 'known' }> }) {
  const [category, setCategory] = useState<Category>(result.product.category)
  const [slot, setSlot] = useState<'midi' | 'soir'>(result.product.slot)
  const [saved, setSaved] = useState(false)

  const save = async (newCategory: Category, newSlot: 'midi' | 'soir') => {
    const updated = await updateProduct({
      data: { productId: result.product.id, category: newCategory, slot: newSlot },
    })
    setCategory(updated.category)
    setSlot(updated.slot)
    setSaved(true)
  }

  return (
    <div className="card scan-result">
      <div className="row">
        <span className="muted">Classé :</span>
        <select
          value={slot}
          onChange={(e) => {
            const s = e.target.value as 'midi' | 'soir'
            setSlot(s)
            void save(category, s)
          }}
        >
          <option value="midi">🌞 Midi</option>
          <option value="soir">🌙 Soir</option>
        </select>
        <select
          value={slot === 'soir' ? 'vege' : category}
          disabled={slot === 'soir'}
          title={slot === 'soir' ? 'Les pots du soir sont toujours végétariens' : undefined}
          onChange={(e) => {
            const c = e.target.value as Category
            setCategory(c)
            void save(c, slot)
          }}
        >
          {CATEGORIES.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
            </option>
          ))}
        </select>
        {saved && <span className="success">✓ corrigé</span>}
      </div>
      {slot === 'soir' && <p className="muted">Pot du soir → végétarien d'office.</p>}
    </div>
  )
}

function NewBarcodeForm({
  result,
  products,
  onDone,
}: {
  result: Extract<ScanResult, { status: 'unknown' }>
  products: { id: number; name: string }[]
  onDone: (msg: string) => void
}) {
  const guess = suggestFromName(result.suggestion?.name)
  const guessedUnits = suggestUnits(result.suggestion?.quantity)
  const top = result.candidates[0] ?? null
  // Nombre de pots : quantité OFF si elle indique un pack ; sinon, si on
  // rattache à un pot unitaire via un EAN voisin, c'est vraisemblablement
  // le pack (souvent ×2) — à vérifier avec le stepper.
  const initialUnits =
    guessedUnits > 1
      ? guessedUnits
      : !result.suggestion?.quantity && top?.via === 'ean' && top.siblingUnits === 1
        ? 2
        : 1
  const unitsInferred = initialUnits > 1 && guessedUnits === 1
  const [mode, setMode] = useState<'new' | 'existing'>(top ? 'existing' : 'new')
  const [name, setName] = useState(result.suggestion?.name ?? '')
  const [brand, setBrand] = useState(result.suggestion?.brand ?? '')
  const [category, setCategory] = useState<Category>(guess.category)
  const [slot, setSlot] = useState<'midi' | 'soir'>(guess.slot)
  const [units, setUnits] = useState(initialUnits)
  const [existingId, setExistingId] = useState<number | ''>(top?.productId ?? '')
  const [busy, setBusy] = useState(false)

  const submit = async () => {
    setBusy(true)
    try {
      const res = await registerBarcode({
        data:
          mode === 'existing' && existingId !== ''
            ? {
                code: result.barcode,
                unitsPerPack: units,
                existingProductId: existingId,
                imageUrl: result.suggestion?.imageUrl ?? undefined,
              }
            : {
                code: result.barcode,
                unitsPerPack: units,
                newProduct: {
                  name,
                  brand: brand || undefined,
                  imageUrl: result.suggestion?.imageUrl ?? undefined,
                  category,
                  slot,
                },
                // Rapprochement proposé mais refusé : ne plus le reproposer
                rejectedCandidateIds: result.candidates.map((c) => c.productId),
              },
      })
      onDone(`+${res.added} « ${res.product.name} » → stock : ${res.product.stock}`)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="card scan-result">
      <h2>Nouveau code-barres : {result.barcode}</h2>
      {result.suggestion?.imageUrl && (
        <div className="row">
          <img className="thumb" src={result.suggestion.imageUrl} alt="" />
          <span className="muted">
            {result.suggestion.name} {result.suggestion.quantity ? `(${result.suggestion.quantity})` : ''}
          </span>
        </div>
      )}
      {!result.suggestion && (
        <p className="muted">Produit introuvable sur Open Food Facts — saisie manuelle.</p>
      )}
      {result.suggestion && !result.suggestion.name && (
        <p className="muted">
          ⚠️ Open Food Facts connaît ce code mais sans nom de produit — saisis le nom depuis
          l'étiquette.
        </p>
      )}

      {top && (
        <div className="card match-banner">
          🔗 <strong>Même produit que « {top.productName} » ?</strong>
          <div className="muted">
            {top.reason}. Ce code sera rattaché à ce produit : <strong>un seul stock</strong>, pas
            de doublon.
          </div>
        </div>
      )}

      <label>Ce code correspond à…</label>
      <select value={mode} onChange={(e) => setMode(e.target.value as 'new' | 'existing')}>
        <option value="new">Un nouveau produit</option>
        <option value="existing">Un produit déjà en stock (pot unitaire ou pack)</option>
      </select>
      {top && mode === 'new' && (
        <p className="muted">
          Rapprochement avec « {top.productName} » refusé : la fusion ne sera plus proposée.
        </p>
      )}

      {mode === 'existing' ? (
        <>
          <label>Produit existant</label>
          <select value={existingId} onChange={(e) => setExistingId(Number(e.target.value))}>
            <option value="">— choisir —</option>
            {[
              ...result.candidates.map((c) => ({ id: c.productId, name: c.productName, suggested: true })),
              ...products
                .filter((p) => !result.candidates.some((c) => c.productId === p.id))
                .map((p) => ({ id: p.id, name: p.name, suggested: false })),
            ].map((p) => (
              <option key={p.id} value={p.id}>
                {p.suggested ? '★ ' : ''}
                {p.name}
              </option>
            ))}
          </select>
        </>
      ) : (
        <>
          <label>Nom du produit</label>
          <input value={name} onChange={(e) => setName(e.target.value)} />
          <label>Marque</label>
          <input value={brand} onChange={(e) => setBrand(e.target.value)} />
          <label>Catégorie {slot === 'soir' && <span className="muted">(soir = toujours végé)</span>}</label>
          <select
            value={slot === 'soir' ? 'vege' : category}
            disabled={slot === 'soir'}
            onChange={(e) => setCategory(e.target.value as Category)}
          >
            {CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
          <label>Créneau</label>
          <select
            value={slot}
            onChange={(e) => {
              const s = e.target.value as 'midi' | 'soir'
              setSlot(s)
              if (s === 'soir') setCategory('vege')
            }}
          >
            <option value="midi">Midi</option>
            <option value="soir">Soir (pot spécial soir)</option>
          </select>
          {guess.matched && (
            <p className="muted">
              Détection auto : {guess.slot} / {guess.category} ({guess.matched}) — vérifie avant
              d'enregistrer.
            </p>
          )}
        </>
      )}

      <label>Nombre de pots dans ce code-barres (pack)</label>
      <div className="row stepper">
        <button
          type="button"
          className="secondary"
          onClick={() => setUnits((u) => Math.max(1, u - 1))}
          disabled={units <= 1}
          aria-label="Moins"
        >
          −
        </button>
        <span className="stepper-value">{units}</span>
        <button
          type="button"
          className="secondary"
          onClick={() => setUnits((u) => Math.min(12, u + 1))}
          aria-label="Plus"
        >
          +
        </button>
        {guessedUnits > 1 && (
          <span className="muted">
            pack de {guessedUnits} détecté ({result.suggestion?.quantity})
          </span>
        )}
        {unitsInferred && (
          <span className="muted">
            probablement le pack du pot unitaire {top?.siblingCode} — vérifie le nombre
          </span>
        )}
      </div>

      <div style={{ marginTop: '1rem' }}>
        <button
          onClick={submit}
          disabled={busy || (mode === 'new' ? !name.trim() : existingId === '')}
        >
          Enregistrer et ajouter au stock
        </button>
      </div>
    </div>
  )
}
