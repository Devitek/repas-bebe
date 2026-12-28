import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { Trans, useLingui } from '@lingui/react/macro'
import { CategorySelect, Segmented, SLOT_OPTIONS, useToast } from '../ui'
import { updateProduct } from '../../server/products'
import { packLabel } from './types'
import type { Category, KnownResult, SavedResult, Slot } from './types'

// A — pot connu : « +2 Ajouté au stock », puis « Bien classé ? » avec
// correction enregistrée immédiatement (sur cet écran uniquement).
export function KnownCard({ result }: { result: KnownResult }) {
  const { t, i18n } = useLingui()
  const toast = useToast()
  const p = result.product
  const [slot, setSlot] = useState<Slot>(p.slot)
  // Catégorie du midi : gardée au soir (affiché « végétarien »), pour la
  // retrouver si on revient sur « Midi »
  const [category, setCategory] = useState<Category>(p.category)
  const [corrected, setCorrected] = useState(false)
  const [saving, setSaving] = useState(false)

  const save = async (nextSlot: Slot, nextCategory: Category) => {
    const prev = { slot, category }
    setSlot(nextSlot)
    setCategory(nextCategory)
    setSaving(true)
    try {
      const updated = await updateProduct({ data: { productId: p.id, slot: nextSlot, category: nextCategory } })
      setSlot(updated.slot)
      if (updated.slot === 'midi') setCategory(updated.category)
      setCorrected(true)
    } catch {
      setSlot(prev.slot)
      setCategory(prev.category)
      toast({
        kind: 'erreur',
        message: t`Pas de connexion : le classement n'est pas enregistré`,
        action: { label: t`Réessayer`, onClick: () => void save(nextSlot, nextCategory) },
      })
    } finally {
      setSaving(false)
    }
  }

  const meta = [p.brand, packLabel(i18n, result.added)].filter(Boolean).join(' · ')
  const stock = p.stock
  return (
    <div className="result-card">
      <div className="result-card__head">
        <span className="result-card__plus" aria-hidden="true">
          +{result.added}
        </span>
        <div className="result-card__titles">
          <span className="result-card__lead">
            <Trans>Ajouté au stock</Trans>
          </span>
          <span className="result-card__name">{p.name}</span>
          <span className="result-card__meta">
            <Trans>
              {meta} · stock : <b>{stock}</b>
            </Trans>
          </span>
        </div>
      </div>
      <div className="result-card__sep" />
      <div className="result-card__classify" aria-busy={saving || undefined}>
        <div className="result-card__row">
          <span className="result-card__label">
            <Trans>Bien classé ?</Trans>
          </span>
          {corrected && (
            <span className="result-card__ok" role="status">
              <Trans>✓ corrigé</Trans>
            </span>
          )}
        </div>
        {/* Désactivés pendant l'envoi : deux appuis rapides ne se croisent pas */}
        <Segmented
          options={SLOT_OPTIONS}
          value={slot}
          onChange={(s) => void save(s, category)}
          label={t`Créneau`}
          disabled={saving}
        />
        <CategorySelect value={category} onChange={(c) => void save(slot, c)} locked={slot === 'soir'} disabled={saving} />
        {slot === 'soir' && <span className="result-card__help">{t`Pot du soir → toujours végétarien.`}</span>}
      </div>
      <Link to="/produit/$id" params={{ id: String(p.id) }} search={{ from: 'scan' }} className="result-card__link">
        <Trans>Voir la fiche produit</Trans>
        <span aria-hidden="true">›</span>
      </Link>
    </div>
  )
}

// Après l'enregistrement d'un nouveau code.
export function SavedCard({ saved }: { saved: SavedResult }) {
  const { t, i18n } = useLingui()
  const brand = saved.brand
  const stock = saved.stock
  const pack = packLabel(i18n, saved.added)
  return (
    <div className="result-card">
      <div className="result-card__head">
        <span className="result-card__plus" aria-hidden="true">
          +{saved.added}
        </span>
        <div className="result-card__titles">
          <span className="result-card__lead">{saved.isNew ? t`Nouveau produit enregistré` : t`Code rattaché, ajouté au stock`}</span>
          <span className="result-card__name">{saved.name}</span>
          <span className="result-card__meta">
            {brand ? (
              <Trans>
                {brand} · stock : <b>{stock}</b> · {pack}
              </Trans>
            ) : (
              <Trans>
                stock : <b>{stock}</b> · {pack}
              </Trans>
            )}
          </span>
        </div>
      </div>
      <Link
        to="/produit/$id"
        params={{ id: String(saved.productId) }}
        search={{ from: 'scan' }}
        className="result-card__link result-card__link--sep"
      >
        <Trans>Voir la fiche produit</Trans>
        <span aria-hidden="true">›</span>
      </Link>
    </div>
  )
}
