import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { CategorySelect, Segmented, SLOT_OPTIONS, useToast } from '../ui'
import { updateProduct } from '../../server/products'
import { packLabel } from './types'
import type { Category, KnownResult, SavedResult, Slot } from './types'

// A — pot connu : « +2 Ajouté au stock », puis « Bien classé ? » avec
// correction enregistrée immédiatement (sur cet écran uniquement).
export function KnownCard({ result }: { result: KnownResult }) {
  const toast = useToast()
  const p = result.product
  const [slot, setSlot] = useState<Slot>(p.slot)
  const [category, setCategory] = useState<Category>(p.category)
  const [corrected, setCorrected] = useState(false)
  const [saving, setSaving] = useState(false)

  const save = async (nextSlot: Slot, nextCategory: Category) => {
    const prev = { slot, category }
    setSlot(nextSlot)
    setCategory(nextSlot === 'soir' ? 'vege' : nextCategory)
    setSaving(true)
    try {
      const updated = await updateProduct({ data: { productId: p.id, slot: nextSlot, category: nextCategory } })
      setSlot(updated.slot)
      setCategory(updated.category)
      setCorrected(true)
    } catch {
      setSlot(prev.slot)
      setCategory(prev.category)
      toast({
        kind: 'erreur',
        message: "Pas de connexion : le classement n'est pas enregistré",
        action: { label: 'Réessayer', onClick: () => void save(nextSlot, nextCategory) },
      })
    } finally {
      setSaving(false)
    }
  }

  const meta = [p.brand, packLabel(result.added)].filter(Boolean).join(' · ')
  return (
    <div className="result-card">
      <div className="result-card__head">
        <span className="result-card__plus" aria-hidden="true">
          +{result.added}
        </span>
        <div className="result-card__titles">
          <span className="result-card__lead">Ajouté au stock</span>
          <span className="result-card__name">{p.name}</span>
          <span className="result-card__meta">
            {meta} · stock : <b>{p.stock}</b>
          </span>
        </div>
      </div>
      <div className="result-card__sep" />
      <div className="result-card__classify" aria-busy={saving || undefined}>
        <div className="result-card__row">
          <span className="result-card__label">Bien classé ?</span>
          {corrected && (
            <span className="result-card__ok" role="status">
              ✓ corrigé
            </span>
          )}
        </div>
        <Segmented options={SLOT_OPTIONS} value={slot} onChange={(s) => void save(s, category)} label="Créneau" />
        <CategorySelect value={category} onChange={(c) => void save(slot, c)} locked={slot === 'soir'} />
        {slot === 'soir' && <span className="result-card__help">Pot du soir → toujours végétarien.</span>}
      </div>
      <Link to="/produit/$id" params={{ id: String(p.id) }} search={{ from: 'scan' }} className="result-card__link">
        Voir la fiche produit<span aria-hidden="true">›</span>
      </Link>
    </div>
  )
}

// Après l'enregistrement d'un nouveau code.
export function SavedCard({ saved }: { saved: SavedResult }) {
  const meta = [saved.brand].filter(Boolean)
  return (
    <div className="result-card">
      <div className="result-card__head">
        <span className="result-card__plus" aria-hidden="true">
          +{saved.added}
        </span>
        <div className="result-card__titles">
          <span className="result-card__lead">{saved.isNew ? 'Nouveau produit enregistré' : 'Code rattaché, ajouté au stock'}</span>
          <span className="result-card__name">{saved.name}</span>
          <span className="result-card__meta">
            {meta.length > 0 && <>{meta.join(' · ')} · </>}stock : <b>{saved.stock}</b> · {packLabel(saved.added)}
          </span>
        </div>
      </div>
      <Link
        to="/produit/$id"
        params={{ id: String(saved.productId) }}
        search={{ from: 'scan' }}
        className="result-card__link result-card__link--sep"
      >
        Voir la fiche produit<span aria-hidden="true">›</span>
      </Link>
    </div>
  )
}
