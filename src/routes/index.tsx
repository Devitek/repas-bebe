import { createFileRoute, useRouter } from '@tanstack/react-router'
import { useState } from 'react'
import { generateMenu, getMenuForWeek, validateMenu } from '../server/menu'

export const Route = createFileRoute('/')({
  loader: async () => {
    const data = await getMenuForWeek({ data: {} })
    return { menuData: data }
  },
  component: MenuPage,
})

const DAY_NAMES = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche']

function formatDay(iso: string): string {
  const d = new Date(iso + 'T00:00:00')
  const name = DAY_NAMES[(d.getDay() + 6) % 7]
  return `${name} ${d.getDate()}`
}

function MenuPage() {
  const { menuData } = Route.useLoaderData()
  const router = useRouter()
  const [busy, setBusy] = useState(false)

  const regenerate = async () => {
    setBusy(true)
    try {
      await generateMenu({ data: {} })
      await router.invalidate()
    } finally {
      setBusy(false)
    }
  }

  const validate = async () => {
    if (!menuData) return
    setBusy(true)
    try {
      await validateMenu({ data: { menuId: menuData.menu.id } })
      await router.invalidate()
    } finally {
      setBusy(false)
    }
  }

  // Regrouper les entrées par jour
  const days = new Map<string, { midi?: (typeof entries)[number]; soir?: (typeof entries)[number] }>()
  const entries = menuData?.entries ?? []
  for (const e of entries) {
    const d = days.get(e.day) ?? {}
    if (e.slot === 'midi') d.midi = e
    else d.soir = e
    days.set(e.day, d)
  }

  return (
    <div>
      <h1>Menu de la semaine</h1>

      <div className="row" style={{ marginBottom: '1rem' }}>
        <button onClick={regenerate} disabled={busy}>
          {menuData ? '🔄 Régénérer' : '✨ Générer le menu'}
        </button>
        {menuData && menuData.menu.status === 'draft' && (
          <button className="secondary" onClick={validate} disabled={busy}>
            ✅ Valider (décompte du stock)
          </button>
        )}
        {menuData?.menu.status === 'validated' && (
          <span className="success">Menu validé — stock décompté</span>
        )}
      </div>

      {!menuData && (
        <div className="card">
          <p className="muted">
            Pas encore de menu pour cette semaine. Scanne quelques pots puis génère un menu !
          </p>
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
          {[...days.entries()].map(([day, meals]) => (
            <div className="menu-day" key={day}>
              <div className="dayname">{formatDay(day)}</div>
              <Meal label="Midi" entry={meals.midi} />
              <Meal label="Soir" entry={meals.soir} />
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function Meal({
  label,
  entry,
}: {
  label: string
  entry?: {
    slot: string
    productName: string | null
    productCategory: string | null
    productSlot: string | null
    productImage: string | null
  }
}) {
  if (!entry?.productName) {
    return (
      <div className="meal empty">
        <span className="slotlabel">{label}</span>
        <span>— pas de pot dispo —</span>
      </div>
    )
  }
  // Pot du midi servi le soir = fallback végé faute de pots "soir" en stock
  const isFallback = entry.slot === 'soir' && entry.productSlot === 'midi'
  return (
    <div className="meal">
      <span className="slotlabel">{label}</span>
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
    </div>
  )
}
