import { createFileRoute, Link, useRouter } from '@tanstack/react-router'
import { useEffect, useMemo, useState } from 'react'
import { Plural, Trans, useLingui } from '@lingui/react/macro'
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
import { useRatingChild } from '../components/rating/Rating'
import { ChildAvatar } from '../components/ChildAvatar'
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

function StockPage() {
  const { products, duplicates } = Route.useLoaderData()
  const { t } = useLingui()
  const router = useRouter()
  const toast = useToast()
  // Plusieurs enfants : les notes affichées sont celles de l'enfant courant
  const kid = useRatingChild()
  const kidName = kid?.name ?? ''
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
        message: isNetworkError(e) ? t`Pas de connexion` : t`Le stock n'a pas pu être modifié`,
        action: { label: t`Réessayer`, onClick: () => void adjust(p, delta) },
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
      toast({ kind: 'erreur', message: isNetworkError(e) ? t`Pas de connexion` : failure })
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
        <h1 className="page__title">
          <Trans>Stock</Trans>
        </h1>
        <EmptyState
          illustration="placard"
          title={<Trans>Aucun pot pour l'instant</Trans>}
          action={
            <Link to="/scan" className={buttonClass('primary', 'xl', true)}>
              <Trans>Scanner mes pots</Trans>
            </Link>
          }
        >
          <Trans>Scanne les pots en les rangeant : chacun s'ajoute tout seul au stock.</Trans>
        </EmptyState>
      </div>
    )
  }

  const why = (p: Pair) => {
    if (p.via !== 'ean') return t`Même marque, nom proche`
    const keepTail = p.keepCode.slice(-6)
    const dropTail = p.dropCode.slice(-6)
    return t`Codes-barres voisins (…${keepTail} ⇄ …${dropTail}) et nom proche`
  }

  const side = (id: number) => {
    const p = byId.get(id)
    return p ? { id: p.id, name: p.name, imageUrl: p.imageUrl, stock: stockOf(p), codes: p.codes } : null
  }

  const midiCount = counts.midi
  const soirCount = counts.soir
  const restockCount = counts.restock
  const pills: { value: Filter; label: string; extra?: string }[] = [
    { value: 'all', label: t`Tous` },
    { value: 'midi', label: t`☀ Midi ${midiCount}` },
    { value: 'soir', label: t`☾ Soir ${soirCount}` },
    { value: 'restock', label: t`À racheter ${restockCount}`, extra: 'pill--restock' },
  ]
  const productCount = products.length
  const pairCount = duplicates.pairs.length
  const dismissedCount = duplicates.dismissedCount

  return (
    <div className="page stock">
      <header className="stock__head">
        <h1 className="page__title">
          <Trans>Stock</Trans>
        </h1>
        <span className="stock__count">
          <Trans>
            <Plural value={totalPots} one="# pot" other="# pots" /> ·{' '}
            <Plural value={productCount} one="# produit" other="# produits" />
          </Trans>
        </span>
        <Link to="/stock/inventaire" className={buttonClass('secondary', 'sm', false, 'stock__inv')}>
          <Trans>Inventaire</Trans>
        </Link>
        <label className="search">
          <span className="search__icon" aria-hidden="true" />
          <span className="sr-only">
            <Trans>Chercher un pot</Trans>
          </span>
          <input
            type="search"
            placeholder={t`Chercher un pot, une marque…`}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <div className="pills" role="radiogroup" aria-label={t`Filtrer le stock`}>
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

      {kid && (
        <p className="rfor-note">
          <span className="rfor-note__av" aria-hidden="true">
            <ChildAvatar child={kid} size={20} />
          </span>
          <Trans>Notes de {kidName}</Trans>
        </p>
      )}

      {invPots !== null && (
        <Banner
          kind="info"
          lead={<Trans>Inventaire en cours :</Trans>}
          action={
            <Link to="/stock/inventaire" className="banner__link">
              <Trans>Reprendre l'inventaire</Trans>
            </Link>
          }
        >
          <Plural
            value={invPots}
            one="# pot déjà compté sur ce téléphone."
            other="# pots déjà comptés sur ce téléphone."
          />
        </Banner>
      )}

      {(duplicates.pairs.length > 0 || duplicates.dismissedCount > 0) && (
        <section className="dups" aria-label={t`Doublons probables`}>
          {duplicates.pairs.length > 0 && (
            <>
              <div className="dups__intro">
                <h2 className="dups__title">
                  <Plural value={pairCount} one="# doublon probable" other="# doublons probables" />
                </h2>
                <p className="dups__text">
                  <Trans>
                    Le même pot enregistré deux fois (souvent le pot et son pack). Fusionner regroupe les codes-barres et
                    additionne le stock.
                  </Trans>
                </p>
                {duplicates.dismissedCount > 0 && (
                  <RefusedLine count={duplicates.dismissedCount} onRestore={() => setConfirmRestore(true)} desktop />
                )}
              </div>
              {duplicates.pairs.map((p) => {
                const dropName = p.dropName
                const keepName = p.keepName
                return (
                  <div className="dup" key={`${p.keepId}-${p.dropId}`}>
                    <div className="dup__text">
                      <span className="dup__names">
                        <Trans>
                          « {dropName} » <span className="dup__and">et</span> « {keepName} »
                        </Trans>
                      </span>
                      <span className="dup__why">{why(p)}</span>
                    </div>
                    <div className="dup__actions">
                      <Button variant="confirm" size="sm" onClick={() => setMergePair(p)} disabled={busy}>
                        <Trans>Fusionner</Trans>
                      </Button>
                      <Button
                        variant="secondary"
                        size="sm"
                        disabled={busy}
                        onClick={() =>
                          void act(
                            () => dismissDuplicate({ data: { productA: p.keepId, productB: p.dropId } }),
                            t`Ne sera plus proposé`,
                            t`Le refus n'a pas pu être enregistré`,
                          )
                        }
                      >
                        <Trans>Pas le même</Trans>
                      </Button>
                    </div>
                  </div>
                )
              })}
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
        <p className="stock__none">
          {query ? <Trans>Aucun pot ne correspond à « {query} ».</Trans> : <Trans>Aucun pot ne correspond.</Trans>}
        </p>
      ) : (
        <div className="stock__sections">
          {[
            { key: 'midi', title: t`☀ Pots du midi`, items: midi },
            { key: 'soir', title: t`☾ Pots du soir`, items: soir },
          ].map((s) => {
            if (s.items.length === 0) return false
            const nProducts = s.items.length
            const nPots = s.items.reduce((n, p) => n + stockOf(p), 0)
            return (
              <section key={s.key} className="ssection" aria-label={s.title}>
                <div className="ssection__head">
                  <h2 className="ssection__title">{s.title}</h2>
                  <span className="ssection__sub">
                    {s.key === 'soir' ? (
                      <Trans>
                        <Plural value={nProducts} one="# produit" other="# produits" /> ·{' '}
                        <Plural value={nPots} one="# pot" other="# pots" /> · toujours végétariens
                      </Trans>
                    ) : (
                      <Trans>
                        <Plural value={nProducts} one="# produit" other="# produits" /> ·{' '}
                        <Plural value={nPots} one="# pot" other="# pots" />
                      </Trans>
                    )}
                  </span>
                </div>
                <div className="ssection__list">
                  {s.items.map((p) => (
                    <StockRow key={p.id} product={p} stock={stockOf(p)} onAdjust={(d) => void adjust(p, d)} />
                  ))}
                </div>
              </section>
            )
          })}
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
            t`Produits fusionnés`,
            t`La fusion n'a pas pu être faite`,
          )
          if (ok) setMergePair(null)
        }}
      />

      <ConfirmSheet
        open={confirmRestore}
        title={t`Reproposer les rapprochements refusés ?`}
        confirmLabel={t`Reproposer`}
        loading={busy}
        onClose={() => setConfirmRestore(false)}
        onConfirm={async () => {
          const ok = await act(
            () => clearDismissedDuplicates(),
            t`Rapprochements reproposés`,
            t`L'action n'a pas pu être faite`,
          )
          if (ok) setConfirmRestore(false)
        }}
      >
        <p className="sheet__text">
          <Plural
            value={dismissedCount}
            one="La paire refusée sera de nouveau proposée à la fusion."
            other="Les # paires refusées seront de nouveau proposées à la fusion."
          />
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
        {desktop ? (
          <Plural value={count} one="# refusé" other="# refusés" />
        ) : (
          <Plural value={count} one="# rapprochement refusé" other="# rapprochements refusés" />
        )}
      </span>
      <Button variant="link" size="sm" onClick={onRestore}>
        <Trans>Reproposer</Trans>
      </Button>
    </div>
  )
}
