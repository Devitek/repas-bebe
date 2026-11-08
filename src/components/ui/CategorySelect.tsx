import { useId } from 'react'
import { CATEGORY, CATEGORY_ORDER } from '../../lib/categories'
import type { Category } from '../../db/schema'
import { CategoryBadge } from './Badges'

// Sélecteur de catégorie : affiche le badge ; un <select> natif transparent
// par-dessus garde le comportement accessible (clavier, lecteur d'écran,
// roue native sur mobile). `locked` : pot du soir → toujours végétarien.
export function CategorySelect({
  value,
  onChange,
  locked = false,
  modified = false,
  label = 'Catégorie',
}: {
  value: Category
  onChange: (c: Category) => void
  locked?: boolean
  modified?: boolean
  label?: string
}) {
  const id = useId()
  const shown = locked ? 'vege' : value
  return (
    <div className={`catselect${locked ? ' is-locked' : ''}${modified ? ' is-modified' : ''}`}>
      <CategoryBadge category={shown} />
      {locked ? (
        <span className="catselect__suffix">verrouillé</span>
      ) : (
        <span className="catselect__chevron" aria-hidden="true">
          ▾
        </span>
      )}
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <select
        id={id}
        className="catselect__native"
        value={shown}
        disabled={locked}
        onChange={(e) => onChange(e.target.value as Category)}
      >
        {CATEGORY_ORDER.map((c) => (
          <option key={c} value={c}>
            {CATEGORY[c].label}
          </option>
        ))}
      </select>
    </div>
  )
}
