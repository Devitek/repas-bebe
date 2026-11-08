import { createFileRoute, useRouter } from '@tanstack/react-router'
import { listProducts, adjustStock, deleteProduct } from '../server/products'

export const Route = createFileRoute('/stock')({
  loader: async () => ({ products: await listProducts() }),
  component: StockPage,
})

function StockPage() {
  const { products } = Route.useLoaderData()
  const router = useRouter()

  const adjust = async (productId: number, delta: number) => {
    await adjustStock({ data: { productId, delta } })
    await router.invalidate()
  }

  const remove = async (productId: number, name: string) => {
    if (!confirm(`Supprimer « ${name} » ?`)) return
    await deleteProduct({ data: { productId } })
    await router.invalidate()
  }

  const midi = products.filter((p) => p.slot === 'midi')
  const soir = products.filter((p) => p.slot === 'soir')

  return (
    <div>
      <h1>Stock de pots</h1>
      <Section title="🌞 Pots du midi" items={midi} onAdjust={adjust} onRemove={remove} />
      <Section title="🌙 Pots du soir" items={soir} onAdjust={adjust} onRemove={remove} />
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
}: {
  title: string
  items: Awaited<ReturnType<typeof listProducts>>
  onAdjust: (id: number, delta: number) => void
  onRemove: (id: number, name: string) => void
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
                <span className={`badge ${p.category}`}>{p.category}</span>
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
