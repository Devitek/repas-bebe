import { createFileRoute, notFound, useRouter } from '@tanstack/react-router'
import { getProduct } from '../server/products'
import { BackLink } from '../components/Nav'

// Fiche produit — première version (complétée à l'étape suivante de la refonte).
export type ProductFrom = 'menu' | 'stock' | 'scan'

export const Route = createFileRoute('/produit/$id')({
  validateSearch: (s: Record<string, unknown>): { from?: ProductFrom } =>
    s.from === 'menu' || s.from === 'stock' || s.from === 'scan' ? { from: s.from } : {},
  loader: async ({ params }) => {
    const product = await getProduct({ data: { id: Number(params.id) } })
    if (!product) throw notFound()
    return { product }
  },
  component: ProductPage,
})

function ProductPage() {
  const { product } = Route.useLoaderData()
  const router = useRouter()
  return (
    <div className="page">
      <BackLink label="Retour" onClick={() => router.history.back()} />
      <h1 className="page__title">{product.name}</h1>
    </div>
  )
}
