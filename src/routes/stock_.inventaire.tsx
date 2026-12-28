import { createFileRoute, Link, useNavigate, useRouter } from '@tanstack/react-router'
import { useEffect, useMemo, useState } from 'react'
import { msg, plural } from '@lingui/core/macro'
import { Plural, Trans, useLingui } from '@lingui/react/macro'
import { listProducts, lookupBarcode } from '../server/products'
import { applyInventory, previewInventory } from '../server/inventory'
import { BackLink } from '../components/Nav'
import { BarcodeField, BottomSheet, Banner, Button, LoadingLine, Stepper, Thumb, useToast } from '../components/ui'
import { ConfirmSheet } from '../components/ConfirmSheet'
import { CameraView } from '../components/scan/CameraView'
import { RETRY_DELAY_MS, useCamera } from '../components/scan/useCamera'
import { NewCodeForm } from '../components/scan/NewCodeForm'
import type { UnknownResult } from '../components/scan/types'
import { packLabel } from '../components/scan/types'
import { potTotal, useInventorySession } from '../lib/inventorySession'
import type { InventoryLine } from '../lib/inventorySession'
import { canonicalEan, formatBarcode } from '../lib/ean'
import { dayName, isoLocal, joinList } from '../lib/dates'
import { errorText, isNetworkError } from '../lib/errors'
import { normalize } from '../lib/suggest'

export const Route = createFileRoute('/stock_/inventaire')({
  loader: async () => ({ products: await listProducts() }),
  component: InventoryPage,
})

const VIEW_ID = 'inventory-view'

type Scan =
  | { kind: 'loading'; code: string }
  | { kind: 'known'; productId: number; added: number }
  | { kind: 'new'; data: UnknownResult }
  | null

function InventoryPage() {
  const { t, i18n } = useLingui()
  const { products } = Route.useLoaderData()
  const navigate = useNavigate()
  const toast = useToast()
  const inv = useInventorySession()
  const [phase, setPhase] = useState<'count' | 'recap'>('count')
  const [scan, setScan] = useState<Scan>(null)
  const [manual, setManual] = useState('')
  const [pickOpen, setPickOpen] = useState(false)
  const [confirmAbandon, setConfirmAbandon] = useState(false)

  // Ouvrir la page démarre une session (ou reprend celle en cours)
  useEffect(() => {
    if (inv.ready && !inv.session) inv.start()
  }, [inv.ready])

  const lines = inv.session?.lines ?? []
  const total = potTotal(inv.session)
  const productCount = lines.length

  const lookup = async (code: string) => {
    // Déjà figée après une lecture ; pas après « Réessayer » ou une saisie
    camera.pause()
    setScan({ kind: 'loading', code })
    try {
      const res = await lookupBarcode({ data: { code } })
      if (res.status === 'known') {
        const p = res.product
        inv.add({ productId: p.id, name: p.name, brand: p.brand, imageUrl: p.imageUrl }, res.added)
        setScan({ kind: 'known', productId: p.id, added: res.added })
      } else {
        setScan({ kind: 'new', data: res })
      }
    } catch (e) {
      setScan(null)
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
    setScan(null)
    if (cam === 'paused') camera.resume()
    else document.querySelector<HTMLInputElement>('.inv .manual input')?.focus()
  }

  const submitManual = () => {
    const code = canonicalEan(manual)
    if (!code) return
    setManual('')
    void lookup(code)
  }

  const finish = async () => {
    await camera.stop()
    setScan(null)
    setPhase('recap')
    window.scrollTo(0, 0)
  }

  if (phase === 'recap') {
    return (
      <Recap
        lines={lines}
        onBack={() => setPhase('count')}
        onDone={async (corrected) => {
          inv.clear()
          toast({
            kind: 'succes',
            message: corrected
              ? i18n._(
                  msg({
                    message: plural(corrected, {
                      one: '✓ Inventaire terminé · # stock corrigé',
                      other: '✓ Inventaire terminé · # stocks corrigés',
                    }),
                  }),
                )
              : t`✓ Inventaire terminé · stock juste`,
          })
          await navigate({ to: '/stock' })
        }}
      />
    )
  }

  const known = scan?.kind === 'known' ? lines.find((l) => l.productId === scan.productId) : undefined
  const knownName = known?.name
  const knownCount = known?.count ?? 0
  const knownText = i18n._(msg({ message: plural(knownCount, { one: '# pot compté', other: '# pots comptés' }) }))

  return (
    <div className="inv">
      <div className="product__top">
        <BackLink label={t`Stock`} onClick={() => void navigate({ to: '/stock' })} />
        <button type="button" className="inv__abandon" onClick={() => setConfirmAbandon(true)}>
          <Trans>Abandonner</Trans>
        </button>
      </div>

      <header className="inv__head">
        <h1 className="page__title">
          <Trans>Inventaire</Trans>
        </h1>
        <p className="inv__sub">
          <Trans>
            Scanne chaque pot du placard, y compris ceux prévus au menu.{' '}
            <b>
              <Plural value={total} one="# pot compté" other="# pots comptés" /> ·{' '}
              <Plural value={productCount} one="# produit" other="# produits" />
            </b>
          </Trans>
        </p>
      </header>

      <CameraView viewId={VIEW_ID} state={cam} onStart={() => void camera.start()} compact={!!scan} pausedLabel={t`pot compté · image figée`} />

      {/* Lecteurs d'écran : toujours présent, sinon l'annonce peut être manquée */}
      <p className="sr-only" role="status">
        {knownName ? t`${knownName} : ${knownText}` : ''}
      </p>
      <div className="scan__results">
        {scan?.kind === 'loading' && (
          <div className="result-card">
            <div className="newcode__titles">
              <span className="newcode__eyebrow">
                <Trans>Code-barres lu</Trans>
              </span>
              <span className="newcode__code">{formatBarcode(scan.code)}</span>
            </div>
            <LoadingLine>
              <Trans>Recherche du pot…</Trans>
            </LoadingLine>
          </div>
        )}
        {scan?.kind === 'known' && known && (
          <div className="result-card">
            <div className="result-card__head">
              <span className="result-card__plus" aria-hidden="true">
                +{scan.added}
              </span>
              <div className="result-card__titles">
                <span className="result-card__lead">
                  <Trans>Compté</Trans>
                </span>
                <span className="result-card__name">{known.name}</span>
                <span className="result-card__meta">
                  {[known.brand, packLabel(i18n, scan.added)].filter(Boolean).join(' · ')}
                </span>
              </div>
            </div>
            <div className="inv__count">
              <span className="result-card__label">
                <Trans>Pots de ce produit comptés</Trans>
              </span>
              <Stepper
                value={known.count}
                onChange={(v) => inv.setCount(known.productId, v)}
                min={0}
                max={999}
                label={t`Pots comptés de ${knownName}`}
              />
            </div>
            <p className="result-card__help">
              <Trans>Plusieurs pots identiques ? Ajuste le nombre au lieu de tous les scanner.</Trans>
            </p>
          </div>
        )}
        {scan?.kind === 'new' && (
          <NewCodeForm
            key={scan.data.barcode}
            result={scan.data}
            products={products}
            onSkip={next}
            onSaved={(saved) => {
              inv.add({ productId: saved.productId, name: saved.name, brand: saved.brand, imageUrl: null }, saved.added)
              setScan({ kind: 'known', productId: saved.productId, added: saved.added })
              toast({ kind: 'succes', message: t`✓ Code enregistré et pot compté` })
            }}
          />
        )}
      </div>

      {scan?.kind !== 'new' && (
        <form
          className="manual"
          onSubmit={(e) => {
            e.preventDefault()
            submitManual()
          }}
        >
          <span className="scan-label">
            <Trans>…ou taper le code-barres</Trans>
          </span>
          <div className="manual__row">
            <BarcodeField value={manual} onChange={setManual} label={t`Code-barres`} hideLabel highlight={cam === 'denied'} />
            <Button
              type="submit"
              variant="dark"
              className="manual__ok"
              disabled={!canonicalEan(manual)}
            >
              <Trans>OK</Trans>
            </Button>
          </div>
          <Button variant="link" size="sm" className="inv__nocode" onClick={() => setPickOpen(true)}>
            <Trans>Compter un pot sans code-barres</Trans>
          </Button>
        </form>
      )}

      {lines.length > 0 && scan?.kind !== 'new' && (
        <section className="inv__list" aria-label={t`Pots comptés`}>
          <h2 className="ssection__title">
            <Trans>Déjà comptés</Trans>
          </h2>
          <div className="ssection__list">
            {lines.map((l) => {
              const lineName = l.name
              return (
              <div className="srow" key={l.productId}>
                <Thumb src={l.imageUrl} alt={l.name} size={44} />
                <span className="srow__link">
                  <span className="srow__name">{l.name}</span>
                  {l.brand && <span className="srow__brand">{l.brand}</span>}
                </span>
                <div className="srow__stepper">
                  <Stepper value={l.count} onChange={(v) => inv.setCount(l.productId, v)} min={0} label={t`Pots comptés de ${lineName}`} />
                </div>
              </div>
              )
            })}
          </div>
        </section>
      )}

      {scan?.kind !== 'new' && scan?.kind !== 'loading' && (
        <div className="inv-actions">
          {cam === 'paused' ? (
            <>
              <Button variant="secondary" size="xl" className="inv-actions__finish" onClick={() => void finish()}>
                <Trans>Terminer</Trans>
              </Button>
              <Button size="xl" className="inv-actions__next" onClick={next}>
                <Trans>Scanner le pot suivant</Trans>
              </Button>
            </>
          ) : (
            <Button size="xl" block onClick={() => void finish()} disabled={!inv.ready}>
              {camOn ? (
                t`Terminer · voir le récapitulatif`
              ) : (
                <Plural value={total} one="Voir le récapitulatif · # pot" other="Voir le récapitulatif · # pots" />
              )}
            </Button>
          )}
        </div>
      )}

      <ProductPicker
        open={pickOpen}
        products={products}
        onClose={() => setPickOpen(false)}
        onPick={(p) => {
          inv.add({ productId: p.id, name: p.name, brand: p.brand, imageUrl: p.imageUrl }, 1)
          setPickOpen(false)
          setScan({ kind: 'known', productId: p.id, added: 1 })
        }}
      />

      <ConfirmSheet
        open={confirmAbandon}
        title={t`Abandonner l'inventaire ?`}
        confirmLabel={t`Abandonner`}
        confirmVariant="danger-solid"
        onClose={() => setConfirmAbandon(false)}
        onConfirm={async () => {
          await camera.stop()
          inv.clear()
          setConfirmAbandon(false)
          await navigate({ to: '/stock' })
        }}
      >
        <p className="sheet__text">
          <Trans>
            Les <Plural value={total} one="# pot compté" other="# pots comptés" /> seront oubliés. Le stock ne change
            pas.
          </Trans>
        </p>
      </ConfirmSheet>
    </div>
  )
}

// Ajout manuel d'un pot sans code-barres : recherche parmi les produits.
function ProductPicker({
  open,
  products,
  onClose,
  onPick,
}: {
  open: boolean
  products: Awaited<ReturnType<typeof listProducts>>
  onClose: () => void
  onPick: (p: Awaited<ReturnType<typeof listProducts>>[number]) => void
}) {
  const { t } = useLingui()
  const [q, setQ] = useState('')
  const list = useMemo(() => {
    const n = normalize(q.trim())
    return products.filter((p) => !n || normalize(`${p.name} ${p.brand ?? ''}`).includes(n))
  }, [q, products])
  return (
    <BottomSheet open={open} onClose={onClose} title={t`Compter un pot sans code-barres`}>
      <label className="search">
        <span className="search__icon" aria-hidden="true" />
        <span className="sr-only">
          <Trans>Chercher un pot</Trans>
        </span>
        <input type="search" placeholder={t`Chercher un pot, une marque…`} value={q} onChange={(e) => setQ(e.target.value)} />
      </label>
      <div className="pick">
        {list.map((p) => (
          <button type="button" key={p.id} className="pick__row" onClick={() => onPick(p)}>
            <Thumb src={p.imageUrl} alt={p.name} size={44} />
            <span className="pick__text">
              <span className="pick__name">{p.name}</span>
              <span className="pick__meta">{[p.brand, p.codes.length ? null : t`sans code-barres`].filter(Boolean).join(' · ')}</span>
            </span>
            <span className="pick__check" aria-hidden="true">
              +
            </span>
          </button>
        ))}
        {list.length === 0 && <p className="stock__none">
            <Trans>Aucun pot ne correspond.</Trans>
          </p>}
      </div>
    </BottomSheet>
  )
}

// ---------- Récapitulatif ----------

function Recap({
  lines,
  onBack,
  onDone,
}: {
  lines: InventoryLine[]
  onBack: () => void
  onDone: (corrected: number) => void
}) {
  const { t, i18n } = useLingui()
  const router = useRouter()
  const toast = useToast()
  const now = new Date()
  const minutes = now.getHours() * 60 + now.getMinutes()
  const today = isoLocal(now)
  // Repas d'aujourd'hui considérés servis après 13 h / 19 h 30 (modifiable)
  const [served, setServed] = useState({ midi: minutes >= 13 * 60, soir: minutes >= 19 * 60 + 30 })
  const [keepIds, setKeepIds] = useState<number[]>([])
  const [data, setData] = useState<Awaited<ReturnType<typeof previewInventory>> | null>(null)
  const [error, setError] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const [applying, setApplying] = useState(false)

  const input = useMemo(
    () => ({
      counts: lines.map((l) => ({ productId: l.productId, count: l.count })),
      keepIds,
      today,
      served,
    }),
    [lines, keepIds, today, served],
  )

  useEffect(() => {
    let cancelled = false
    setError(false)
    previewInventory({ data: input })
      .then((d) => !cancelled && setData(d))
      .catch(() => !cancelled && setError(true))
    return () => {
      cancelled = true
    }
  }, [input])

  const diffs = data?.rows.filter((r) => r.counted !== null && r.delta !== 0) ?? []
  const notFound = data?.rows.filter((r) => r.counted === null) ?? []
  const right = data?.rows.filter((r) => r.counted !== null && r.delta === 0) ?? []
  const corrections = data?.rows.filter((r) => r.delta !== 0).length ?? 0
  const countedTotal = potTotal({ startedAt: '', lines })
  const diffCount = diffs.length
  const rightCount = right.length
  const shortageCount = data?.shortages.length ?? 0
  const shortageList = data
    ? joinList(
        i18n,
        data.shortages.map((s) => {
          const day = dayName(i18n, s.day)
          const name = s.name
          return s.slot === 'midi' ? t`${day} midi (${name})` : t`${day} soir (${name})`
        }),
      )
    : ''
  const withPlanned = !!data && data.rows.some((r) => r.planned > 0)

  const apply = async () => {
    setApplying(true)
    try {
      const res = await applyInventory({ data: input })
      await router.invalidate()
      setConfirm(false)
      onDone(res.corrected)
    } catch (e) {
      toast({
        kind: 'erreur',
        message: isNetworkError(e) ? t`Pas de connexion` : t`L'inventaire n'a pas pu être appliqué`,
        action: { label: t`Réessayer`, onClick: () => void apply() },
      })
    } finally {
      setApplying(false)
    }
  }

  return (
    <div className="inv inv--recap">
      <div className="product__top">
        <BackLink label={t`Reprendre le comptage`} onClick={onBack} />
      </div>
      <header className="inv__head">
        <h1 className="page__title">
          <Trans>Récapitulatif</Trans>
        </h1>
        <p className="inv__sub">
          <Trans>
            <Plural value={countedTotal} one="# pot compté" other="# pots comptés" />. Vérifie avant d'appliquer : rien
            n'est modifié tant que tu n'as pas validé.
          </Trans>
        </p>
      </header>

      {error && (
        <Banner kind="erreur" lead={t`Pas de connexion.`}>
          <Trans>Le récapitulatif n'a pas pu être calculé, réessaie dans un instant.</Trans>
        </Banner>
      )}
      {!data && !error && (
        <LoadingLine>
          <Trans>Calcul des écarts…</Trans>
        </LoadingLine>
      )}

      {data && (
        <>
          {data.todaySlots.length > 0 && (
            <section className="pcard">
              <h2 className="pcard__title">
                <Trans>Repas d'aujourd'hui déjà servis ?</Trans>
              </h2>
              <p className="pcard__help">
                <Trans>
                  Un repas déjà servi n'est plus dans le placard ; un repas à venir y est encore et sera déduit du
                  compte.
                </Trans>
              </p>
              <div className="inv__served">
                {data.todaySlots.map((slot) => (
                  <button
                    key={slot}
                    type="button"
                    role="switch"
                    aria-checked={served[slot]}
                    className={`inv__chip${served[slot] ? ' is-on' : ''}`}
                    onClick={() => setServed({ ...served, [slot]: !served[slot] })}
                  >
                    {served[slot] ? '✓ ' : ''}
                    {slot === 'midi' ? t`Midi servi` : t`Soir servi`}
                  </button>
                ))}
              </div>
            </section>
          )}

          {data.shortages.length > 0 && (
            <Banner
              kind="alerte"
              lead={i18n._(
                msg({
                  message: plural(shortageCount, { one: '# repas prévu sans pot :', other: '# repas prévus sans pot :' }),
                }),
              )}
              action={
                <Link to="/" className="banner__link">
                  <Trans>Ouvrir le menu pour les remplacer</Trans>
                </Link>
              }
            >
              <Trans>
                {shortageList}.{' '}
                <Plural
                  value={shortageCount}
                  one="Ce pot n'est plus dans le placard."
                  other="Ces pots ne sont plus dans le placard."
                />
              </Trans>
            </Banner>
          )}

          <section className="ssection">
            <div className="ssection__head">
              <h2 className="ssection__title">
                <Trans>Écarts</Trans>
              </h2>
              <span className="ssection__sub">
                <Plural value={diffCount} one="# produit" other="# produits" />
              </span>
            </div>
            {diffs.length === 0 ? (
              <p className="pcard__muted inv__none">
                <Trans>Aucun écart sur les pots comptés.</Trans>
              </p>
            ) : (
              <div className="ssection__list">
                {diffs.map((r) => (
                  <RecapRow key={r.productId} row={r} />
                ))}
              </div>
            )}
          </section>

          {notFound.length > 0 && (
            <section className="ssection">
              <div className="ssection__head">
                <h2 className="ssection__title">
                  <Trans>Pas trouvés</Trans>
                </h2>
                <span className="ssection__sub">
                  <Trans>en stock dans l'app mais pas scannés</Trans>
                </span>
              </div>
              <div className="ssection__list">
                {notFound.map((r) => {
                  const keep = keepIds.includes(r.productId)
                  const stock = r.stock
                  const planned = r.planned
                  return (
                    <label className={`srow inv__nf${keep ? ' is-kept' : ''}`} key={r.productId}>
                      <input
                        type="checkbox"
                        className="inv__check"
                        checked={!keep}
                        onChange={() =>
                          setKeepIds(keep ? keepIds.filter((id) => id !== r.productId) : [...keepIds, r.productId])
                        }
                      />
                      <Thumb src={r.imageUrl} alt={r.name} size={44} />
                      <span className="srow__link">
                        <span className="srow__name">{r.name}</span>
                        <span className="srow__brand">
                          {keep ? t`gardé à ${stock}` : `${stock} → 0`}
                          {planned > 0 && (
                            <>
                              {' · '}
                              <Plural value={planned} one="# pot prévu au menu" other="# pots prévus au menu" />
                            </>
                          )}
                        </span>
                      </span>
                    </label>
                  )
                })}
              </div>
              <p className="pcard__help inv__help">
                <Trans>Coché : plus aucun pot en stock. Décoche ceux que tu as oublié de scanner.</Trans>
              </p>
            </section>
          )}

          {right.length > 0 && (
            <p className="inv__right">
              ✓ <Plural value={rightCount} one="# produit juste" other="# produits justes" />
            </p>
          )}

          <div className="inv-actions">
            <Button variant="secondary" size="xl" className="inv-actions__finish" onClick={onBack}>
              <Trans>Reprendre</Trans>
            </Button>
            {corrections > 0 ? (
              <Button size="xl" className="inv-actions__next" onClick={() => setConfirm(true)}>
                <Plural value={corrections} one="Appliquer # correction" other="Appliquer # corrections" />
              </Button>
            ) : (
              <Button size="xl" className="inv-actions__next" onClick={() => onDone(0)}>
                <Trans>Stock juste · terminer</Trans>
              </Button>
            )}
          </div>
        </>
      )}

      <ConfirmSheet
        open={confirm}
        title={t`Appliquer l'inventaire ?`}
        confirmLabel={i18n._(msg({ message: plural(corrections, { one: 'Corriger # stock', other: 'Corriger # stocks' }) }))}
        loading={applying}
        onClose={() => setConfirm(false)}
        onConfirm={() => void apply()}
      >
        <p className="sheet__text">
          {withPlanned ? (
            <Trans>
              Le stock de <Plural value={corrections} one="# produit" other="# produits" /> sera remplacé par ce que tu
              as compté, moins les pots des repas validés à venir.
            </Trans>
          ) : (
            <Trans>
              Le stock de <Plural value={corrections} one="# produit" other="# produits" /> sera remplacé par ce que tu
              as compté.
            </Trans>
          )}
        </p>
      </ConfirmSheet>
    </div>
  )
}

function RecapRow({ row: r }: { row: Awaited<ReturnType<typeof previewInventory>>['rows'][number] }) {
  const counted = r.counted
  const planned = r.planned
  return (
    <div className="srow">
      <Thumb src={r.imageUrl} alt={r.name} size={44} />
      <span className="srow__link">
        <span className="srow__name">{r.name}</span>
        <span className="srow__brand">
          <Trans>compté {counted}</Trans>
          {planned > 0 && (
            <>
              {' · '}
              <Plural value={planned} one="dont # prévu au menu" other="dont # prévus au menu" />
            </>
          )}
        </span>
      </span>
      <span className="inv__delta">
        <span className="inv__stock">
          {r.stock} → <b>{r.newStock}</b>
        </span>
        <span className={`inv__diff ${r.delta > 0 ? 'is-plus' : 'is-minus'}`}>
          {r.delta > 0 ? `+${r.delta}` : `−${-r.delta}`}
        </span>
      </span>
    </div>
  )
}
