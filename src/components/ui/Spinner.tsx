export function Spinner({ onDark = false, label }: { onDark?: boolean; label?: string }) {
  return (
    <span
      className={`spinner${onDark ? ' spinner--on-dark' : ''}`}
      role={label ? 'status' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    />
  )
}

// Ligne de chargement discrète (ex. « Recherche sur Open Food Facts… »)
export function LoadingLine({ children }: { children: React.ReactNode }) {
  return (
    <div className="loading-line" role="status">
      <Spinner />
      <span>{children}</span>
    </div>
  )
}

// Lignes squelettes (feuille « Remplacer » en chargement)
export function SkeletonRows({ count = 3 }: { count?: number }) {
  const widths = ['70%', '55%', '62%', '48%']
  return (
    <div className="skeleton-list" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <div className="skeleton-row" key={i}>
          <span className="skeleton-row__thumb" />
          <span className="skeleton-row__lines">
            <span className="skeleton-row__line" style={{ width: widths[i % widths.length] }} />
            <span className="skeleton-row__line skeleton-row__line--sub" />
          </span>
        </div>
      ))}
    </div>
  )
}
