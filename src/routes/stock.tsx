import { createFileRoute, useRouter } from '@tanstack/react-router'
import {
  listProducts,
  adjustStock,
  deleteProduct,
  updateProduct,
  listDuplicates,
  mergeProducts,
  dismissDuplicate,
  clearDismissedDuplicates,
} from '../server/products'
import type { Category } from '../db/schema'

export const Route = createFileRoute('/stock')({
  loader: async () => {
    const [products, duplicates] = await Promise.all([listProducts(), listDuplicates()])
    return { products, duplicates }
  },
  component: StockPage,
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

function StockPage() {
  const { products, duplicates } = Route.useLoaderData()
  const router = useRouter()

  const merge = async (keepId: number, dropId: number) => {
    await mergeProducts({ data: { keepId, dropId } })
    await router.invalidate()
  }

  const dismiss = async (productA: number, productB: number) => {
    await dismissDuplicate({ data: { productA, productB } })
    await router.invalidate()
  }

  const restoreDismissed = async () => {
    if (!confirm('Reproposer toutes les fusions refusées ?')) return
    await clearDismissedDuplicates()
    await router.invalidate()
  }

  const adjust = async (productId: number, delta: number) => {
    await adjustStock({ data: { productId, delta } })
    await router.invalidate()
  }

  const remove = async (productId: number, name: string) => {
    if (!confirm(`Supprimer « ${name} » ?`)) return
    await deleteProduct({ data: { productId } })
    await router.invalidate()
  }

  const update = async (productId: number, category: Category, slot: 'midi' | 'soir') => {
    await updateProduct({ data: { productId, category, slot } })
    await router.invalidate()
  }

  const midi = products.filter((p) => p.slot === 'midi')
  const soir = products.filter((p) => p.slot === 'soir')

  return (
    <div className="legacy-page">
      <h1>Stock de pots</h1>
      {duplicates.pairs.length > 0 && (
        <div className="card match-banner">
          <strong>🔗 Doublons probables</strong>
          <p className="muted">
            Même produit enregistré deux fois (ex. pot unitaire et pack avec des codes-barres
            différents). La fusion regroupe les codes-barres et additionne le stock. Si ce ne
            sont pas les mêmes, refuse : la paire ne sera plus proposée.
          </p>
          {duplicates.pairs.map((d) => (
            <div className="row" key={`${d.keepId}-${d.dropId}`} style={{ marginTop: '0.5rem' }}>
              <span>
                « {d.dropName} » → « {d.keepName} »
                <span className="muted"> ({d.reason})</span>
              </span>
              <button className="small" onClick={() => merge(d.keepId, d.dropId)}>
                Fusionner
              </button>
              <button className="small secondary" onClick={() => dismiss(d.keepId, d.dropId)}>
                Pas le même produit
              </button>
            </div>
          ))}
        </div>
      )}
      {duplicates.dismissedCount > 0 && (
        <p className="muted">
          {duplicates.dismissedCount} rapprochement(s) refusé(s).{' '}
          <button className="small secondary" onClick={restoreDismissed}>
            Reproposer
          </button>
        </p>
      )}
      <Section title="🌞 Pots du midi" items={midi} onAdjust={adjust} onRemove={remove} onUpdate={update} />
      <Section title="🌙 Pots du soir" items={soir} onAdjust={adjust} onRemove={remove} onUpdate={update} />
      {products.length === 0 && (
        <div className="card">
          <p className="muted">Aucun produit. Va sur la page Scanner pour ajouter des pots !</p>
        </div>
      )}
    </div>
  )
}

function Section({
  title,
  items,
  onAdjust,
  onRemove,
  onUpdate,
}: {
  title: string
  items: Awaited<ReturnType<typeof listProducts>>
  onAdjust: (id: number, delta: number) => void
  onRemove: (id: number, name: string) => void
  onUpdate: (id: number, category: Category, slot: 'midi' | 'soir') => void
}) {
  if (items.length === 0) return null
  return (
    <div className="card">
      <h2>{title}</h2>
      <table>
        <thead>
          <tr>
            <th></th>
            <th>Produit</th>
            <th>Catégorie</th>
            <th>Créneau</th>
            <th>Stock</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {items.map((p) => (
            <tr key={p.id}>
              <td>{p.imageUrl ? <img className="thumb" src={p.imageUrl} alt="" /> : '🫙'}</td>
              <td>
                {p.name}
                {p.brand && <div className="muted">{p.brand}</div>}
              </td>
              <td>
                <select
                  value={p.category}
                  disabled={p.slot === 'soir'}
                  title={p.slot === 'soir' ? 'Les pots du soir sont toujours végétariens' : 'Corriger la catégorie'}
                  onChange={(e) => onUpdate(p.id, e.target.value as Category, p.slot)}
                >
                  {CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </td>
              <td>
                <select
                  value={p.slot}
                  title="Corriger le créneau"
                  onChange={(e) => onUpdate(p.id, p.category, e.target.value as 'midi' | 'soir')}
                >
                  <option value="midi">Midi</option>
                  <option value="soir">Soir</option>
                </select>
              </td>
              <td>
                <strong>{p.stock}</strong>
              </td>
              <td>
                <div className="row">
                  <button className="small secondary" onClick={() => onAdjust(p.id, -1)}>
                    −
                  </button>
                  <button className="small secondary" onClick={() => onAdjust(p.id, 1)}>
                    +
                  </button>
                  <button className="small secondary" onClick={() => onRemove(p.id, p.name)}>
                    🗑
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
