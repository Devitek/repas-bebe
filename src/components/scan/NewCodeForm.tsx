import { useMemo, useState } from 'react'
import { Button, CategorySelect, PotIcon, Segmented, Stepper, TextField, Thumb, useToast } from '../ui'
import { registerBarcode } from '../../server/products'
import { suggestFromName, suggestUnits, unitSizeFrom } from '../../lib/suggest'
import { CATEGORY } from '../../lib/categories'
import { formatBarcode } from '../../lib/ean'
import { isNetworkError } from '../../lib/errors'
import type { Category, ProductRow, SavedResult, Slot, UnknownResult } from './types'

const SLOT_NEW = [
  { value: 'midi' as const, label: '☀ Midi' },
  { value: 'soir' as const, label: '☾ Soir', sub: 'pot spécial soir' },
]

// B — code inconnu : aperçu Open Food Facts, rapprochement, choix
// « produit déjà en stock » / « nouveau produit », compteur de pots (1 à 12,
// sans clavier), bouton fixe « Enregistrer et ajouter N ».
export function NewCodeForm({
  result,
  products,
  onSaved,
  onSkip,
}: {
  result: UnknownResult
  products: ProductRow[]
  onSaved: (s: SavedResult) => void
  onSkip: () => void
}) {
  const toast = useToast()
  const off = result.suggestion
  // Base partagée (si activée) : prioritaire sur Open Food Facts et sur la détection
  const shared = result.shared
  const sharedName = shared?.name ?? null
  const guess = suggestFromName(sharedName ?? off?.name)
  const guessedUnits = suggestUnits(off?.quantity)
  const top = result.candidates[0] ?? null
  // Rattachement d'un pack à un pot unitaire sans quantité OFF : 2 pots par défaut
  const inferredPack = !shared && guessedUnits === 1 && !off?.quantity && top?.via === 'ean' && top.siblingUnits === 1
  const initialUnits = shared ? shared.units : guessedUnits > 1 ? guessedUnits : inferredPack ? 2 : 1
  const sharedFields = shared
    ? [
        shared.name && 'nom',
        shared.brand && 'marque',
        shared.category && 'catégorie',
        shared.slot && 'créneau',
        'nombre de pots',
        shared.unitSize && 'contenance',
      ].filter(Boolean)
    : []

  const [choice, setChoice] = useState<'existing' | 'new'>(top ? 'existing' : 'new')
  const [existingId, setExistingId] = useState<number | null>(top?.productId ?? null)
  const [query, setQuery] = useState('')
  const [name, setName] = useState(sharedName ?? off?.name ?? '')
  const [brand, setBrand] = useState(shared?.brand ?? off?.brand ?? '')
  const [slot, setSlot] = useState<Slot>(shared?.slot ?? guess.slot)
  const [category, setCategory] = useState<Category>(
    (shared?.slot ?? guess.slot) === 'soir' ? 'vege' : (shared?.category ?? guess.category),
  )
  const [units, setUnits] = useState(initialUnits)
  const [saving, setSaving] = useState(false)

  const candidateIds = new Set(result.candidates.map((c) => c.productId))
  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return []
    return products
      .filter((p) => !candidateIds.has(p.id))
      .filter((p) => `${p.name} ${p.brand ?? ''}`.toLowerCase().includes(q))
      .slice(0, 6)
  }, [query, products])
  // Produit choisi hors suggestions : reste visible en tête de liste
  const chosenExtra =
    existingId !== null && !candidateIds.has(existingId) && !searchResults.some((p) => p.id === existingId)
      ? products.find((p) => p.id === existingId)
      : undefined

  const chosen = products.find((p) => p.id === existingId)
  const missing = choice === 'new' ? !name.trim() : existingId === null
  const sub =
    choice === 'existing'
      ? chosen
        ? `rattaché à « ${chosen.name} »`
        : 'choisis le produit'
      : name.trim()
        ? 'nouveau produit'
        : 'il manque le nom'

  const save = async () => {
    if (missing) return
    setSaving(true)
    try {
      const unitSize = shared?.unitSize ?? unitSizeFrom(off?.quantity) ?? undefined
      const res = await registerBarcode({
        data:
          choice === 'existing'
            ? {
                code: result.barcode,
                unitsPerPack: units,
                existingProductId: existingId!,
                imageUrl: off?.imageUrl ?? undefined,
                unitSize,
              }
            : {
                code: result.barcode,
                unitsPerPack: units,
                newProduct: {
                  name: name.trim(),
                  brand: brand.trim() || undefined,
                  imageUrl: off?.imageUrl ?? undefined,
                  unitSize,
                  category,
                  slot,
                },
                // Rapprochement proposé mais refusé : ne plus le reproposer
                rejectedCandidateIds: result.candidates.map((c) => c.productId),
              },
      })
      onSaved({
        productId: res.product.id,
        name: res.product.name,
        brand: choice === 'existing' ? (chosen?.brand ?? null) : brand.trim() || null,
        stock: res.product.stock,
        added: res.added,
        isNew: choice === 'new',
      })
    } catch (e) {
      toast({
        kind: 'erreur',
        message: isNetworkError(e) ? 'Pas de connexion' : "Ce code n'a pas pu être enregistré",
        action: { label: 'Réessayer', onClick: () => void save() },
      })
    } finally {
      setSaving(false)
    }
  }

  const countHint = shared
    ? `${shared.units > 1 ? `Pack de ${shared.units}` : 'Pot unitaire'} d'après la base partagée`
    : guessedUnits > 1
      ? `Pack de ${guessedUnits} détecté (${off?.quantity?.replace(/\s*x\s*/i, ' × ')})`
      : inferredPack && top
        ? `Sans doute le pack du pot unitaire ${top.siblingCode} — vérifie`
        : null

  return (
    <div className="result-card result-card--form">
      <div className="newcode__head">
        <div className="newcode__titles">
          <span className="newcode__eyebrow">Nouveau code-barres</span>
          <span className="newcode__code">{formatBarcode(result.barcode)}</span>
        </div>
        <Button variant="link" size="sm" onClick={onSkip}>
          Ignorer
        </Button>
      </div>

      {/* Aperçu Open Food Facts */}
      {off?.name ? (
        <div className="off off--found">
          <Thumb src={off.imageUrl} alt={off.name} size={64} />
          <div className="off__text">
            <span className="off__lead">Trouvé sur Open Food Facts</span>
            <span className="off__name">{off.name}</span>
            <span className="off__meta">{[off.brand, off.quantity?.replace(/\s*x\s*/i, ' × ')].filter(Boolean).join(' · ')}</span>
          </div>
        </div>
      ) : off && !sharedName ? (
        <div className="off off--noname">
          {off.imageUrl ? <Thumb src={off.imageUrl} alt="" size={64} /> : <span className="off__ph"><PotIcon /></span>}
          <span>
            <b>Open Food Facts connaît ce code, mais sans nom.</b> Recopie le nom depuis l'étiquette.
          </span>
        </div>
      ) : sharedName ? null : (
        <div className="off off--notfound">
          <span>
            <b>Inconnu d'Open Food Facts.</b> Pas grave : remplis les infos à la main.
          </span>
        </div>
      )}

      {shared && (
        <div className="off off--shared">
          <span>
            <b>Corrigé par la base partagée</b> ({sharedFields.join(', ')}){sharedName ? ` : ${sharedName}` : ''}.
            Vérifie avec l'étiquette avant d'enregistrer.
          </span>
        </div>
      )}

      {/* Rapprochement */}
      {top && (
        <div className="match">
          <b className="match__lead">Même produit que « {top.productName} » ?</b>
          <span>
            {top.via === 'shared' ? (
              <>
                La base partagée relie ce code à <span className="match__code">{top.siblingCode}</span>, déjà en stock.
              </>
            ) : top.via === 'ean' ? (
              <>
                Code-barres voisin de <span className="match__code">{top.siblingCode}</span>
                {top.reason.includes('nom proche') ? ' et nom proche' : ''}.
              </>
            ) : (
              'Nom très proche.'
            )}{' '}
            Ce code sera rattaché à ce produit : un seul stock, pas de doublon.
          </span>
        </div>
      )}

      {/* Choix */}
      <fieldset className="choice">
        <legend className="scan-label">Ce code-barres correspond à…</legend>
        <label className={`choice__opt${choice === 'existing' ? ' is-on' : ''}`}>
          <input type="radio" name="choice" checked={choice === 'existing'} onChange={() => setChoice('existing')} />
          <span className="choice__dot" aria-hidden="true" />
          <span>
            Un produit déjà en stock <span className="choice__muted">(l'autre format : pot ou pack)</span>
          </span>
        </label>
        {choice === 'existing' && (
          <div className="pick" role="radiogroup" aria-label="Produit déjà en stock">
            {result.candidates.map((c) => {
              const p = products.find((x) => x.id === c.productId)
              return (
                <PickRow
                  key={c.productId}
                  name={c.productName}
                  meta={[p?.brand, p ? `${p.stock} en stock` : null, 'suggestion'].filter(Boolean).join(' · ')}
                  image={p?.imageUrl ?? null}
                  suggested
                  on={existingId === c.productId}
                  onPick={() => setExistingId(c.productId)}
                />
              )
            })}
            {[...(chosenExtra ? [chosenExtra] : []), ...searchResults].map((p) => (
              <PickRow
                key={p.id}
                name={p.name}
                meta={[p.brand, `${p.stock} en stock`].filter(Boolean).join(' · ')}
                image={p.imageUrl}
                on={existingId === p.id}
                onPick={() => setExistingId(p.id)}
              />
            ))}
            <label className="pick__search">
              <span className="sr-only">Chercher un produit</span>
              <input
                type="search"
                placeholder={`Chercher parmi les ${products.length} produits…`}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>
          </div>
        )}

        <label className={`choice__opt${choice === 'new' ? ' is-on' : ''}`}>
          <input type="radio" name="choice" checked={choice === 'new'} onChange={() => setChoice('new')} />
          <span className="choice__dot" aria-hidden="true" />
          <span>Un nouveau produit</span>
        </label>
        {choice === 'new' && (
          <div className="newprod">
            {top && (
              <span className="newprod__refused">
                Rapprochement avec « {top.productName} » refusé : il ne sera plus proposé.
              </span>
            )}
            <TextField
              label="Nom"
              value={name}
              placeholder="Nom inscrit sur le pot"
              highlight={!!off && !off.name && !name.trim()}
              autoFocus={!!off && !off.name}
              onChange={(e) => setName(e.target.value)}
            />
            <TextField label="Marque" value={brand} placeholder="Marque" onChange={(e) => setBrand(e.target.value)} />
            <div className="field">
              <span className="field__label">Créneau</span>
              <Segmented
                options={SLOT_NEW}
                value={slot}
                label="Créneau"
                onChange={(s) => {
                  setSlot(s)
                  if (s === 'soir') setCategory('vege')
                }}
              />
            </div>
            <div className="field">
              <span className="field__label">Catégorie</span>
              <CategorySelect value={category} onChange={setCategory} locked={slot === 'soir'} />
            </div>
            {guess.matched && !shared?.category && !shared?.slot && (
              <div className="detect">
                Devinés d'après le nom ({guess.matched}) :{' '}
                <b>
                  {guess.slot} · {CATEGORY[guess.category].label}
                </b>
                . Vérifie avant d'enregistrer.
              </div>
            )}
          </div>
        )}
      </fieldset>

      {/* Nombre de pots */}
      <div className="count">
        <span className="scan-label">Combien de pots avec ce code ?</span>
        <Stepper
          size="xl"
          value={units}
          onChange={setUnits}
          min={1}
          max={12}
          unit={(v) => (v > 1 ? 'pots' : 'pot')}
          label="Nombre de pots avec ce code"
        />
        {countHint && <span className="count__hint">{countHint}</span>}
      </div>

      <div className="scan-actions scan-actions--form">
        <Button
          size="xl"
          block
          onClick={save}
          disabled={missing}
          loading={saving}
          loadingLabel="Enregistrement…"
          sub={sub}
        >
          Enregistrer et ajouter {units}
        </Button>
      </div>
    </div>
  )
}

function PickRow({
  name,
  meta,
  image,
  on,
  suggested = false,
  onPick,
}: {
  name: string
  meta: string
  image: string | null
  on: boolean
  suggested?: boolean
  onPick: () => void
}) {
  return (
    <button type="button" role="radio" aria-checked={on} className={`pick__row${on ? ' is-on' : ''}`} onClick={onPick}>
      <Thumb src={image} alt={name} size={44} />
      <span className="pick__text">
        <span className={`pick__name${suggested ? ' is-suggested' : ''}`}>
          {suggested && '★ '}
          {name}
        </span>
        <span className="pick__meta">{meta}</span>
      </span>
      <span className="pick__check" aria-hidden="true">
        {on ? '✓' : ''}
      </span>
    </button>
  )
}
