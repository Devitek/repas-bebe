import { Link } from '@tanstack/react-router'
import { useLingui } from '@lingui/react/macro'
import { CategoryBadge, StatusBadge, Stepper, Thumb } from '../ui'
import { RatingTag } from '../rating/Rating'
import type { listProducts } from '../../server/products'

export type StockProduct = Awaited<ReturnType<typeof listProducts>>[number]

// Ligne produit : toucher la ligne (hors compteur) ouvre la fiche ; seul le
// stock ± reste en accès direct.
export function StockRow({
  product: p,
  stock,
  onAdjust,
}: {
  product: StockProduct
  stock: number
  onAdjust: (delta: number) => void
}) {
  const { t } = useLingui()
  const out = stock === 0
  const name = p.name
  return (
    <div className={`srow${out ? ' is-out' : ''}`}>
      <Thumb src={p.imageUrl} alt={p.name} size={52} dimmed={out} />
      <Link to="/produit/$id" params={{ id: String(p.id) }} search={{ from: 'stock' }} className="srow__link">
        <span className="srow__name">{p.name}</span>
        <span className="srow__meta">
          <span className="srow__brand">{p.brand ?? t`Marque inconnue`}</span>
          <CategoryBadge category={p.category} />
          <RatingTag rating={p.rating} inMenus={p.inMenus} />
          {out && <StatusBadge kind="rupture" />}
          {stock === 1 && <StatusBadge kind="bas" />}
        </span>
      </Link>
      <div className="srow__stepper">
        <Stepper value={stock} onChange={(v) => onAdjust(v - stock)} min={0} label={t`Stock de ${name}`} />
      </div>
      <span className="srow__chevron" aria-hidden="true">
        ›
      </span>
    </div>
  )
}
