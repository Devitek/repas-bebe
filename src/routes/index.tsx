import { createFileRoute, useRouter } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { generateMenu, getMenuForWeek, validateMenu, getAlternatives, replaceEntry } from '../server/menu'

export const Route = createFileRoute('/')({
  loader: async () => {
    const data = await getMenuForWeek({ data: {} })
    return { menuData: data }
  },
  component: MenuPage,
})

const DAY_NAMES = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche']
const GROUP_LABELS: Record<string, string> = { viande: 'viande', poisson: 'poisson', vege: 'végétarien' }

function formatDay(iso: string): string {
  const d = new Date(iso + 'T00:00:00')
  const name = DAY_NAMES[(d.getDay() + 6) % 7]
  return `${name} ${d.getDate()}`
}

type MenuData = NonNullable<Awaited<ReturnType<typeof getMenuForWeek>>>
type Entry = MenuData['entries'][number]
type Alt = Awaited<ReturnType<typeof getAlternatives>>[number]

function MenuPage() {
  const { menuData } = Route.useLoaderData()
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [openEntry, setOpenEntry] = useState<number | null>(null)

  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true)
    setError(null)
    try {
      await fn()
      await router.invalidate()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erreur')
    } finally {
      setBusy(false)
    }
  }

  const regenerate = () =>
    run(async () => {
      setOpenEntry(null)
      await generateMenu({ data: {} })
    })

  const validate = () => {
    if (!menuData) return
    return run(() => validateMenu({ data: { menuId: menuData.menu.id } }))
  }

  const isValidated = menuData?.menu.status === 'validated'

  // Regrouper les entrées par jour
  const entries = menuData?.entries ?? []
  const days = new Map<string, { midi?: Entry; soir?: Entry }>()
  for (const e of entries) {
    const d = days.get(e.day) ?? {}
    if (e.slot === 'midi') d.midi = e
    else d.soir = e
    days.set(e.day, d)
  }

  return (
    <div className="legacy-page">
      <h1>Menu de la semaine</h1>

      <div className="row" style={{ marginBottom: '1rem' }}>
        {!isValidated && (
          <button onClick={regenerate} disabled={busy}>
            {menuData ? '🔄 Régénérer' : '✨ Générer le menu'}
          </button>
        )}
        {menuData && !isValidated && (
          <button className="secondary" onClick={validate} disabled={busy}>
            ✅ Valider (décompte du stock)
          </button>
        )}
        {isValidated && <span className="success">Menu validé — stock décompté</span>}
      </div>

      {error && <div className="card warn-banner">⚠️ {error}</div>}

      {!menuData && (
        <div className="card">
          <p className="muted">
            Pas encore de menu pour cette semaine. Scanne quelques pots puis génère un menu !
          </p>
        </div>
      )}

      {menuData && <p className="muted">Touche un pot pour le remplacer.</p>}

      {(menuData?.missingLunchGroups.length ?? 0) > 0 && (
        <div className="card warn-banner">
          ⚠️ Variété limitée : aucun pot{' '}
          <strong>{menuData!.missingLunchGroups.map((g) => GROUP_LABELS[g] ?? g).join(', ')}</strong> en stock
          pour le midi — certains pots reviennent forcément plusieurs fois.
        </div>
      )}

      {entries.some((e) => e.slot === 'soir' && e.productSlot === 'midi') && (
        <div className="card warn-banner">
          ⚠️ Plus assez de pots « spécial soir » en stock : des pots <strong>végétariens du midi</strong> ont
          été utilisés pour certains soirs. Pense à racheter des pots du soir !
        </div>
      )}

      {menuData && (
        <div className="menu-grid">
          {[...days.entries()].map(([day, meals]) => {
            const open = [meals.midi, meals.soir].find((e) => e && e.id === openEntry)
            return (
              <div className="menu-day" key={day}>
                <div className="dayname">{formatDay(day)}</div>
                <Meal label="Midi" entry={meals.midi} active={open === meals.midi && !!open} onOpen={setOpenEntry} />
                <Meal label="Soir" entry={meals.soir} active={open === meals.soir && !!open} onOpen={setOpenEntry} />
                {open && (
                  <AlternativesPanel
                    key={open.id}
                    entry={open}
                    validated={isValidated}
                    onClose={() => setOpenEntry(null)}
                    onPick={(productId) =>
                      run(async () => {
                        await replaceEntry({ data: { entryId: open.id, productId } })
                        setOpenEntry(null)
                      })
                    }
                    busy={busy}
                  />
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

function Meal({
  label,
  entry,
  active,
  onOpen,
}: {
  label: string
  entry?: Entry
  active: boolean
  onOpen: (id: number | null) => void
}) {
  if (!entry) return <div className="meal empty" />
  // Pot du midi servi le soir = fallback végé faute de pots "soir" en stock
  const isFallback = entry.slot === 'soir' && entry.productSlot === 'midi'
  return (
    <button
      type="button"
      className={`meal meal-btn${active ? ' active' : ''}${entry.productName ? '' : ' empty'}`}
      onClick={() => onOpen(active ? null : entry.id)}
      title="Remplacer ce pot"
    >
      <span className="slotlabel">
        {label} <span className="swap-hint">🔁</span>
      </span>
      {entry.productName ? (
        <>
          <span>{entry.productName}</span>
          <span>
            {entry.productCategory && (
              <span className={`badge ${entry.productCategory}`}>{entry.productCategory}</span>
            )}{' '}
            {isFallback && (
              <span className="warn" title="Plus de pots « spécial soir » en stock">
                ⚠️ pot du midi
              </span>
            )}
          </span>
        </>
      ) : (
        <span>— pas de pot dispo —</span>
      )}
    </button>
  )
}

function AlternativesPanel({
  entry,
  validated,
  onClose,
  onPick,
  busy,
}: {
  entry: Entry
  validated: boolean
  onClose: () => void
  onPick: (productId: number) => void
  busy: boolean
}) {
  const [alts, setAlts] = useState<Alt[] | null>(null)
  const [showAll, setShowAll] = useState(false)
  const loading = alts === null

  useEffect(() => {
    let cancelled = false
    void getAlternatives({ data: { entryId: entry.id } }).then((a) => {
      if (!cancelled) setAlts(a)
    })
    return () => {
      cancelled = true
    }
  }, [entry.id])

  const shown = alts ? (showAll ? alts : alts.slice(0, 5)) : []

  return (
    <div className="alt-panel">
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <strong>
          Remplacer le {entry.slot} {entry.productName ? `(« ${entry.productName} »)` : ''}
        </strong>
        <button type="button" className="small secondary" onClick={onClose}>
          ✕
        </button>
      </div>
      {validated && (
        <p className="muted">Menu validé : le stock sera corrigé (ancien pot remis, nouveau décompté).</p>
      )}
      {loading && <p className="muted">Chargement…</p>}
      {alts && alts.length === 0 && <p className="muted">Aucun autre pot disponible pour ce créneau.</p>}
      {shown.map((a, i) => (
        <button
          type="button"
          key={a.productId}
          className="alt-item"
          disabled={busy}
          onClick={() => onPick(a.productId)}
        >
          <span>
            {i === 0 && <span className="success">⭐ </span>}
            {a.name} <span className={`badge ${a.category}`}>{a.category}</span>
          </span>
          <span className="muted">
            {a.available} dispo
            {a.notes.length > 0 && <span className="warn"> · {a.notes.join(' · ')}</span>}
          </span>
        </button>
      ))}
      {alts && alts.length > 5 && !showAll && (
        <button type="button" className="small secondary" onClick={() => setShowAll(true)}>
          Voir les {alts.length} pots disponibles
        </button>
      )}
    </div>
  )
}
