// Illustrations des états vides. Le handoff les laisse « à fournir »
// (emplacements rayés) : dessins provisoires simples, aux couleurs des tokens.

export function Illustration({ name }: { name: 'menu' | 'placard' }) {
  return (
    <svg className="illu" viewBox="0 0 180 140" role="img" aria-hidden="true">
      <rect className="illu__fond" x="0" y="0" width="180" height="140" rx="18" />
      {name === 'menu' ? (
        <>
          {/* assiette + cuillère */}
          <ellipse className="illu__ombre" cx="90" cy="112" rx="52" ry="8" />
          <circle className="illu__assiette" cx="90" cy="70" r="40" />
          <circle className="illu__creux" cx="90" cy="70" r="27" />
          <circle className="illu__puree" cx="90" cy="72" r="14" />
          <rect className="illu__cuillere" x="140" y="34" width="7" height="58" rx="3.5" />
          <ellipse className="illu__cuillere" cx="143.5" cy="34" rx="9" ry="12" />
        </>
      ) : (
        <>
          {/* étagère + pots */}
          <rect className="illu__etagere" x="26" y="96" width="128" height="6" rx="3" />
          {[44, 78, 112].map((x, i) => (
            <g key={x}>
              <rect className="illu__couvercle" x={x} y={58} width="24" height="8" rx="3" />
              <rect className={i === 1 ? 'illu__pot illu__pot--vide' : 'illu__pot'} x={x - 2} y={64} width="28" height="32" rx="7" />
            </g>
          ))}
        </>
      )}
    </svg>
  )
}

// Icônes de navigation : contours de 2,5 px.
export function IconMenu() {
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 7h16M4 12h16M4 17h10" />
    </svg>
  )
}

export function IconScan() {
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2M7 12h10" />
    </svg>
  )
}

export function IconStock() {
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
      <rect x="4" y="9" width="16" height="11" rx="2.5" />
      <path d="M6.5 9V6.5A1.5 1.5 0 0 1 8 5h8a1.5 1.5 0 0 1 1.5 1.5V9M10 13h4" />
    </svg>
  )
}
