import { createFileRoute, Link, useRouter } from '@tanstack/react-router'
import { useEffect, useMemo, useState } from 'react'
import {
  listProducts,
  adjustStock,
  listDuplicates,
  mergeProducts,
  dismissDuplicate,
  clearDismissedDuplicates,
} from '../server/products'
import { Banner, Button, EmptyState, useToast } from '../components/ui'
import { buttonClass } from '../components/ui/Button'
import { ConfirmSheet } from '../components/ConfirmSheet'
import { MergeSheet } from '../components/MergeSheet'
import { StockRow } from '../components/stock/StockRow'
import type { StockProduct } from '../components/stock/StockRow'
import { normalize } from '../lib/suggest'
import { isNetworkError } from '../lib/errors'
import { potTotal, readSession } from '../lib/inventorySession'

export const Route = createFileRoute('/stock')({
  loader: async () => {
    const [products, duplicates] = await Promise.all([listProducts(), listDuplicates()])
    return { products, duplicates }
  },
  component: StockPage,
})

type Filter = 'all' | 'midi' | 'soir' | 'restock'
type Pair = Awaited<ReturnType<typeof listDuplicates>>['pairs'][number]

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n > 1 ? many : one}`

function StockPage() {
  const { products, duplicates } = Route.useLoaderData()
  const router = useRouter()
  const toast = useToast()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  // Stock affiché tout de suite (optimiste), corrigé si le serveur échoue
  const [pending, setPending] = useState<Record<number, number>>({})
  const [mergePair, setMergePair] = useState<Pair | null>(null)
  const [confirmRestore, setConfirmRestore] = useState(false)
  const [busy, setBusy] = useState(false)
  // Inventaire en cours sur ce téléphone (lu après hydratation)
  const [invPots, setInvPots] = useState<number | null>(null)
  useEffect(() => {
    const s = readSession()
    setInvPots(s ? potTotal(s) : null)
  }, [])

  const stockOf = (p: StockProduct) => p.stock + (pending[p.id] ?? 0)
  const byId = useMemo(() => new Map(products.map((p) => [p.id, p])), [products])

  const adjust = async (p: StockProduct, delta: number) => {
    if (delta === 0 || stockOf(p) + delta < 0) return
    setPending((x) => ({ ...x, [p.id]: (x[p.id] ?? 0) + delta }))
    try {
      await adjustStock({ data: { productId: p.id, delta } })
      await router.invalidate()
    } catch (e) {
      toast({
        kind: 'erreur',
        message: isNetworkError(e) ? 'Pas de connexion' : "Le stock n'a pas pu être modifié",
        action: { label: 'Réessayer', onClick: () => void adjust(p, delta) },
      })
    } finally {
      setPending((x) => ({ ...x, [p.id]: (x[p.id] ?? 0) - delta }))
    }
  }

  const act = async (fn: () => Promise<unknown>, success: string, failure: string) => {
    setBusy(true)
    try {
      await fn()
      await router.invalidate()
      toast({ kind: 'succes', message: `✓ ${success}` })
      return true
    } catch (e) {
      toast({ kind: 'erreur', message: isNetworkError(e) ? 'Pas de connexion' : failure })
      return false
    } finally {
      setBusy(false)
    }
  }

  // Recherche + filtres
  const q = normalize(query.trim())
  const matches = (p: StockProduct) => !q || normalize(`${p.name} ${p.brand ?? ''}`).includes(q)
  const restock = (p: StockProduct) => stockOf(p) <= 1
  const visible = products.filter(
    (p) =>
      matches(p) &&
      (filter === 'all' ||
        (filter === 'midi' && p.slot === 'midi') ||
        (filter === 'soir' && p.slot === 'soir') ||
        (filter === 'restock' && restock(p))),
  )
  const midi = visible.filter((p) => p.slot === 'midi')
  const soir = visible.filter((p) => p.slot === 'soir')
  const totalPots = products.reduce((s, p) => s + stockOf(p), 0)
  const counts = {
    midi: products.filter((p) => p.slot === 'midi').length,
    soir: products.filter((p) => p.slot === 'soir').length,
    restock: products.filter(restock).length,
  }

  if (products.length === 0) {
    return (
      <div className="page stock">
        <h1 className="page__title">Stock</h1>
        <EmptyState
          illustration="placard"
          title="Aucun pot pour l'instant"
          action={
            <Link to="/scan" className={buttonClass('primary', 'xl', true)}>
              Scanner mes pots
            </Link>
          }
        >
          Scanne les pots en les rangeant : chacun s'ajoute tout seul au stock.
        </EmptyState>
      </div>
    )
  }

  const why = (p: Pair) =>
    p.via === 'ean'
      ? `Codes-barres voisins (…${p.keepCode.slice(-6)} ⇄ …${p.dropCode.slice(-6)}) et nom proche`
      : 'Même marque, nom proche'

  const side = (id: number) => {
    const p = byId.get(id)
    return p ? { id: p.id, name: p.name, imageUrl: p.imageUrl, stock: stockOf(p), codes: p.codes } : null
  }

  const pills: { value: Filter; label: string; extra?: string }[] = [
    { value: 'all', label: 'Tous' },
    { value: 'midi', label: `☀ Midi ${counts.midi}` },
    { value: 'soir', label: `☾ Soir ${counts.soir}` },
    { value: 'restock', label: `À racheter ${counts.restock}`, extra: 'pill--restock' },
  ]

  return (
    <div className="page stock">
      <header className="stock__head">
        <h1 className="page__title">Stock</h1>
        <span className="stock__count">
          {plural(totalPots, 'pot')} · {plural(products.length, 'produit')}
        </span>
        <Link to="/stock/inventaire" className={buttonClass('secondary', 'sm', false, 'stock__inv')}>
          Inventaire
        </Link>
        <label className="search">
          <span className="search__icon" aria-hidden="true" />
          <span className="sr-only">Chercher un pot</span>
          <input
            type="search"
            placeholder="Chercher un pot, une marque…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <div className="pills" role="radiogroup" aria-label="Filtrer le stock">
          {pills.map((f) => (
            <button
              key={f.value}
              type="button"
              role="radio"
              aria-checked={filter === f.value}
              className={`pill pill--${f.value}${filter === f.value ? ' is-active' : ''}${f.extra ? ` ${f.extra}` : ''}`}
              onClick={() => setFilter(f.value === filter && f.value === 'restock' ? 'all' : f.value)}
            >
              {f.label}
            </button>
          ))}
        </div>
      </header>

      {invPots !== null && (
        <Banner
          kind="info"
          lead="Inventaire en cours :"
          action={
            <Link to="/stock/inventaire" className="banner__link">
              Reprendre l'inventaire
            </Link>
          }
        >
          {invPots} pot{invPots > 1 ? 's' : ''} déjà compté{invPots > 1 ? 's' : ''} sur ce téléphone.
        </Banner>
      )}

      {(duplicates.pairs.length > 0 || duplicates.dismissedCount > 0) && (
        <section className="dups" aria-label="Doublons probables">
          {duplicates.pairs.length > 0 && (
            <>
              <div className="dups__intro">
                <h2 className="dups__title">{plural(duplicates.pairs.length, 'doublon probable', 'doublons probables')}</h2>
                <p className="dups__text">
                  Le même pot enregistré deux fois (souvent le pot et son pack). Fusionner regroupe les codes-barres et
                  additionne le stock.
                </p>
                {duplicates.dismissedCount > 0 && (
                  <RefusedLine count={duplicates.dismissedCount} onRestore={() => setConfirmRestore(true)} desktop />
                )}
              </div>
              {duplicates.pairs.map((p) => (
                <div className="dup" key={`${p.keepId}-${p.dropId}`}>
                  <div className="dup__text">
                    <span className="dup__names">
                      « {p.dropName} » <span className="dup__and">et</span> « {p.keepName} »
                    </span>
                    <span className="dup__why">{why(p)}</span>
                  </div>
                  <div className="dup__actions">
                    <Button variant="confirm" size="sm" onClick={() => setMergePair(p)} disabled={busy}>
                      Fusionner
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={busy}
                      onClick={() =>
                        void act(
                          () => dismissDuplicate({ data: { productA: p.keepId, productB: p.dropId } }),
                          'Ne sera plus proposé',
                          "Le refus n'a pas pu être enregistré",
                        )
                      }
                    >
                      Pas le même
                    </Button>
                  </div>
                </div>
              ))}
            </>
          )}
          {duplicates.dismissedCount > 0 && (
            <RefusedLine
              count={duplicates.dismissedCount}
              onRestore={() => setConfirmRestore(true)}
              alone={duplicates.pairs.length === 0}
            />
          )}
        </section>
      )}

      {visible.length === 0 ? (
        <p className="stock__none">Aucun pot ne correspond{query ? ` à « ${query} »` : ''}.</p>
      ) : (
        <div className="stock__sections">
          {[
            { key: 'midi', title: '☀ Pots du midi', items: midi, sub: '' },
            { key: 'soir', title: '☾ Pots du soir', items: soir, sub: ' · toujours végétariens' },
          ].map(
            (s) =>
              s.items.length > 0 && (
                <section key={s.key} className="ssection" aria-label={s.title}>
                  <div className="ssection__head">
                    <h2 className="ssection__title">{s.title}</h2>
                    <span className="ssection__sub">
                      {plural(s.items.length, 'produit')} · {plural(s.items.reduce((n, p) => n + stockOf(p), 0), 'pot')}
                      {s.sub}
                    </span>
                  </div>
                  <div className="ssection__list">
                    {s.items.map((p) => (
                      <StockRow key={p.id} product={p} stock={stockOf(p)} onAdjust={(d) => void adjust(p, d)} />
                    ))}
                  </div>
                </section>
              ),
          )}
        </div>
      )}

      <MergeSheet
        keep={mergePair ? side(mergePair.keepId) : null}
        drop={mergePair ? side(mergePair.dropId) : null}
        loading={busy}
        onClose={() => setMergePair(null)}
        onConfirm={async () => {
          const p = mergePair!
          const ok = await act(
            () => mergeProducts({ data: { keepId: p.keepId, dropId: p.dropId } }),
            'Produits fusionnés',
            "La fusion n'a pas pu être faite",
          )
          if (ok) setMergePair(null)
        }}
      />

      <ConfirmSheet
        open={confirmRestore}
        title="Reproposer les rapprochements refusés ?"
        confirmLabel="Reproposer"
        loading={busy}
        onClose={() => setConfirmRestore(false)}
        onConfirm={async () => {
          const ok = await act(() => clearDismissedDuplicates(), 'Rapprochements reproposés', "L'action n'a pas pu être faite")
          if (ok) setConfirmRestore(false)
        }}
      >
        <p className="sheet__text">
          {duplicates.dismissedCount > 1
            ? `Les ${duplicates.dismissedCount} paires refusées seront de nouveau proposées à la fusion.`
            : 'La paire refusée sera de nouveau proposée à la fusion.'}
        </p>
      </ConfirmSheet>
    </div>
  )
}

function RefusedLine({
  count,
  onRestore,
  desktop = false,
  alone = false,
}: {
  count: number
  onRestore: () => void
  desktop?: boolean
  alone?: boolean
}) {
  return (
    <div className={`dups__refused${desktop ? ' dups__refused--desk' : ' dups__refused--mobile'}${alone ? ' is-alone' : ''}`}>
      <span>
        {plural(count, desktop ? 'refusé' : 'rapprochement refusé', desktop ? 'refusés' : 'rapprochements refusés')}
      </span>
      <Button variant="link" size="sm" onClick={onRestore}>
        Reproposer
      </Button>
    </div>
  )
}
