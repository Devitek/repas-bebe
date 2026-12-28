import { useMemo, useState } from 'react'
import { msg, plural } from '@lingui/core/macro'
import { Trans, useLingui } from '@lingui/react/macro'
import { Button, CategorySelect, PotIcon, Segmented, Stepper, TextField, Thumb, useToast } from '../ui'
import { registerBarcode } from '../../server/products'
import { normalizeUnitSize, suggestFromName, suggestUnits, unitSizeFrom } from '../../lib/suggest'
import { CATEGORY } from '../../lib/categories'
import { formatBarcode } from '../../lib/ean'
import { errorText, isNetworkError } from '../../lib/errors'
import { ageLabel } from '../../lib/child'
import { ChildAvatar } from '../ChildAvatar'
import { AgeBox, AgeSheet, ageFit, useFromAgeLabel, useKidAges } from '../product/AgeSheet'
import type { Category, ProductRow, SavedResult, Slot, UnknownResult } from './types'

// Longueur d'un nom ou d'une marque (limite de la base partagée) : Open Food
// Facts en a parfois de plus longs
const MAX_TEXT = 120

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
  const { t, i18n } = useLingui()
  const toast = useToast()
  const SLOT_NEW = [
    { value: 'midi' as const, label: t`☀ Midi` },
    { value: 'soir' as const, label: t`☾ Soir`, sub: t`pot spécial soir` },
  ]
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
        shared.name && t`nom`,
        shared.brand && t`marque`,
        shared.category && t`catégorie`,
        shared.slot && t`créneau`,
        t`nombre de pots`,
        shared.unitSize && t`contenance`,
        shared.minAgeMonths && t`âge`,
      ].filter(Boolean)
    : []

  const [choice, setChoice] = useState<'existing' | 'new'>(top ? 'existing' : 'new')
  const [existingId, setExistingId] = useState<number | null>(top?.productId ?? null)
  const [query, setQuery] = useState('')
  const [name, setName] = useState((sharedName ?? off?.name ?? '').slice(0, MAX_TEXT))
  const [brand, setBrand] = useState((shared?.brand ?? off?.brand ?? '').slice(0, MAX_TEXT))
  // Contenance d'un pot : préremplie (base partagée, puis Open Food Facts), modifiable
  const [unitSizeText, setUnitSizeText] = useState(shared?.unitSize ?? unitSizeFrom(off?.quantity) ?? '')
  const unitSizeValue = normalizeUnitSize(unitSizeText)
  const unitSizeInvalid = choice === 'new' && unitSizeValue === undefined
  const [slot, setSlot] = useState<Slot>(shared?.slot ?? guess.slot)
  const [category, setCategory] = useState<Category>(
    (shared?.slot ?? guess.slot) === 'soir' ? 'vege' : (shared?.category ?? guess.category),
  )
  // Le soir impose « végétarien » ; `category` garde le choix du midi
  const effectiveCategory: Category = slot === 'soir' ? 'vege' : category
  const [units, setUnits] = useState(initialUnits)
  // Âge recommandé : base partagée, sinon Open Food Facts (catégorie ou nom)
  const initialAge = shared?.minAgeMonths ?? off?.minAgeMonths ?? null
  const ageSource = shared?.minAgeMonths ? 'shared' : off?.minAgeMonths ? 'off' : null
  const [minAge, setMinAge] = useState<number | null>(initialAge)
  const [ageSheet, setAgeSheet] = useState(false)
  const kids = useKidAges()
  const fromAge = useFromAgeLabel()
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
  const chosenName = chosen?.name
  const missing = choice === 'new' ? !name.trim() || unitSizeInvalid : existingId === null
  const sub =
    choice === 'existing'
      ? chosen
        ? t`rattaché à « ${chosenName} »`
        : t`choisis le produit`
      : !name.trim()
        ? t`il manque le nom`
        : unitSizeInvalid
          ? t`contenance illisible`
          : t`nouveau produit`

  const save = async () => {
    if (missing) return
    setSaving(true)
    try {
      // Produit existant : complète sa contenance s'il n'en a pas ; nouveau produit : celle saisie
      const unitSize =
        choice === 'existing' ? (shared?.unitSize ?? unitSizeFrom(off?.quantity) ?? undefined) : (unitSizeValue ?? undefined)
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
                  category: effectiveCategory,
                  slot,
                  minAgeMonths: minAge,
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
        message: isNetworkError(e) ? t`Pas de connexion` : errorText(i18n, e),
        // Refus du serveur (code déjà enregistré…) : réessayer n'y changerait rien
        action: isNetworkError(e) ? { label: t`Réessayer`, onClick: () => void save() } : undefined,
      })
    } finally {
      setSaving(false)
    }
  }

  const quantity = off?.quantity?.replace(/\s*x\s*/i, ' × ')
  const topName = top?.productName
  const siblingCode = top?.siblingCode
  const sharedUnits = shared?.units ?? 1
  const countHint = shared
    ? i18n._(
        msg({
          message: plural(sharedUnits, {
            one: "Pot unitaire d'après la base partagée",
            other: "Pack de # d'après la base partagée",
          }),
        }),
      )
    : guessedUnits > 1
      ? t`Pack de ${guessedUnits} détecté (${quantity})`
      : inferredPack && top
        ? t`Sans doute le pack du pot unitaire ${siblingCode} — vérifie`
        : null
  const fields = sharedFields.join(', ')
  const matched = guess.matched ? i18n._(guess.matched) : ''
  const guessSlot = guess.slot === 'soir' ? t`soir` : t`midi`
  const guessCategory = i18n._(CATEGORY[guess.category].label)
  const productCount = products.length
  // Âge deviné par Open Food Facts (pas par la base partagée), pour la note
  const offAge = ageSource === 'off' && initialAge != null ? fromAge(initialAge).toLocaleLowerCase(i18n.locale) : null
  const showGuess = !!guess.matched && !shared?.category && !shared?.slot

  return (
    <div className="result-card result-card--form">
      <div className="newcode__head">
        <div className="newcode__titles">
          <span className="newcode__eyebrow">
            <Trans>Nouveau code-barres</Trans>
          </span>
          <span className="newcode__code">{formatBarcode(result.barcode)}</span>
        </div>
        <Button variant="link" size="sm" onClick={onSkip}>
          <Trans>Ignorer</Trans>
        </Button>
      </div>

      {/* Aperçu Open Food Facts */}
      {off?.name ? (
        <div className="off off--found">
          <Thumb src={off.imageUrl} alt={off.name} size={64} />
          <div className="off__text">
            <span className="off__lead">
              <Trans>Trouvé sur Open Food Facts</Trans>
            </span>
            <span className="off__name">{off.name}</span>
            <span className="off__meta">{[off.brand, quantity].filter(Boolean).join(' · ')}</span>
          </div>
        </div>
      ) : off && !sharedName ? (
        <div className="off off--noname">
          {off.imageUrl ? <Thumb src={off.imageUrl} alt="" size={64} /> : <span className="off__ph"><PotIcon /></span>}
          <span>
            <Trans>
              <b>Open Food Facts connaît ce code, mais sans nom.</b> Recopie le nom depuis l'étiquette.
            </Trans>
          </span>
        </div>
      ) : sharedName ? null : (
        <div className="off off--notfound">
          <span>
            <Trans>
              <b>Inconnu d'Open Food Facts.</b> Pas grave : remplis les infos à la main.
            </Trans>
          </span>
        </div>
      )}

      {shared && (
        <div className="off off--shared">
          <span>
            {sharedName ? (
              <Trans>
                <b>Corrigé par la base partagée</b> ({fields}) : {sharedName}. Vérifie avec l'étiquette avant
                d'enregistrer.
              </Trans>
            ) : (
              <Trans>
                <b>Corrigé par la base partagée</b> ({fields}). Vérifie avec l'étiquette avant d'enregistrer.
              </Trans>
            )}
          </span>
        </div>
      )}

      {/* Rapprochement */}
      {top && (
        <div className="match">
          <b className="match__lead">
            <Trans>Même produit que « {topName} » ?</Trans>
          </b>
          <span>
            {top.via === 'shared' ? (
              <Trans>
                La base partagée relie ce code à <span className="match__code">{siblingCode}</span>, déjà en stock.
              </Trans>
            ) : top.via === 'ean' ? (
              top.reason.includes('nom proche') ? (
                <Trans>
                  Code-barres voisin de <span className="match__code">{siblingCode}</span> et nom proche.
                </Trans>
              ) : (
                <Trans>
                  Code-barres voisin de <span className="match__code">{siblingCode}</span>.
                </Trans>
              )
            ) : (
              t`Nom très proche.`
            )}{' '}
            <Trans>Ce code sera rattaché à ce produit : un seul stock, pas de doublon.</Trans>
          </span>
        </div>
      )}

      {/* Choix */}
      <fieldset className="choice">
        <legend className="scan-label">
          <Trans>Ce code-barres correspond à…</Trans>
        </legend>
        <label className={`choice__opt${choice === 'existing' ? ' is-on' : ''}`}>
          <input type="radio" name="choice" checked={choice === 'existing'} onChange={() => setChoice('existing')} />
          <span className="choice__dot" aria-hidden="true" />
          <span>
            <Trans>
              Un produit déjà en stock <span className="choice__muted">(l'autre format : pot ou pack)</span>
            </Trans>
          </span>
        </label>
        {choice === 'existing' && (
          <div className="pick" role="radiogroup" aria-label={t`Produit déjà en stock`}>
            {result.candidates.map((c) => {
              const p = products.find((x) => x.id === c.productId)
              const stock = p?.stock
              return (
                <PickRow
                  key={c.productId}
                  name={c.productName}
                  meta={[p?.brand, p ? t`${stock} en stock` : null, t`suggestion`].filter(Boolean).join(' · ')}
                  image={p?.imageUrl ?? null}
                  suggested
                  on={existingId === c.productId}
                  onPick={() => setExistingId(c.productId)}
                />
              )
            })}
            {[...(chosenExtra ? [chosenExtra] : []), ...searchResults].map((p) => {
              const stock = p.stock
              return (
                <PickRow
                  key={p.id}
                  name={p.name}
                  meta={[p.brand, t`${stock} en stock`].filter(Boolean).join(' · ')}
                  image={p.imageUrl}
                  on={existingId === p.id}
                  onPick={() => setExistingId(p.id)}
                />
              )
            })}
            <label className="pick__search">
              <span className="sr-only">
                <Trans>Chercher un produit</Trans>
              </span>
              <input
                type="search"
                placeholder={t`Chercher parmi les ${productCount} produits…`}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>
          </div>
        )}

        <label className={`choice__opt${choice === 'new' ? ' is-on' : ''}`}>
          <input type="radio" name="choice" checked={choice === 'new'} onChange={() => setChoice('new')} />
          <span className="choice__dot" aria-hidden="true" />
          <span>
            <Trans>Un nouveau produit</Trans>
          </span>
        </label>
        {choice === 'new' && (
          <div className="newprod">
            {top && (
              <span className="newprod__refused">
                <Trans>Rapprochement avec « {topName} » refusé : il ne sera plus proposé.</Trans>
              </span>
            )}
            <TextField
              label={t`Nom`}
              value={name}
              maxLength={MAX_TEXT}
              placeholder={t`Nom inscrit sur le pot`}
              highlight={!!off && !off.name && !name.trim()}
              autoFocus={!!off && !off.name}
              onChange={(e) => setName(e.target.value)}
            />
            <TextField label={t`Marque`} value={brand} maxLength={MAX_TEXT} placeholder={t`Marque`} onChange={(e) => setBrand(e.target.value)} />
            <TextField
              label={t`Contenance d'un pot`}
              value={unitSizeText}
              placeholder={t`Ex. 200 g`}
              inputMode="decimal"
              error={unitSizeInvalid ? t`Écris par exemple « 200 g » ou « 190 ml ».` : undefined}
              onChange={(e) => setUnitSizeText(e.target.value)}
              onBlur={() => unitSizeValue && setUnitSizeText(unitSizeValue)}
            />
            <div className="field">
              <span className="field__label">
                <Trans>Créneau</Trans>
              </span>
              <Segmented
                options={SLOT_NEW}
                value={slot}
                label={t`Créneau`}
                onChange={setSlot}
              />
            </div>
            <div className="field">
              <span className="field__label">
                <Trans>Catégorie</Trans>
              </span>
              <CategorySelect value={effectiveCategory} onChange={setCategory} locked={slot === 'soir'} />
            </div>
            {showGuess && offAge ? (
              <div className="detect">
                <Trans>
                  Devinés d'après le nom ({matched}) et Open Food Facts :{' '}
                  <b>
                    {guessSlot} · {guessCategory} · {offAge}
                  </b>
                  . Vérifie avant d'enregistrer.
                </Trans>
              </div>
            ) : showGuess ? (
              <div className="detect">
                <Trans>
                  Devinés d'après le nom ({matched}) :{' '}
                  <b>
                    {guessSlot} · {guessCategory}
                  </b>
                  . Vérifie avant d'enregistrer.
                </Trans>
              </div>
            ) : offAge ? (
              <div className="detect">
                <Trans>
                  Deviné d'après Open Food Facts : <b>{offAge}</b>. Vérifie avant d'enregistrer.
                </Trans>
              </div>
            ) : null}
            <div className="field agefield">
              <span className="field__label agefield__label">
                <Trans>Âge recommandé</Trans>
                {ageSource && minAge === initialAge && (
                  <span className="agefield__src">
                    {ageSource === 'shared' ? <Trans>base partagée</Trans> : <Trans>lu sur Open Food Facts</Trans>}
                  </span>
                )}
              </span>
              <AgeBox value={minAge} onClick={() => setAgeSheet(true)} />
              {minAge == null ? (
                <span className="agefield__help">
                  <Trans>Inconnu : ce pot sera proposé à tous les enfants. Recopie l'âge de l'étiquette s'il y est.</Trans>
                </span>
              ) : (
                kids.map((k) => {
                  const fit = ageFit(minAge, k.months)
                  const kidName = k.child.name
                  const kidAge = k.months != null ? ageLabel(i18n, k.months) : ''
                  return (
                    <div className="agefield__kid" key={k.child.id}>
                      <ChildAvatar child={k.child} size={28} />
                      <span className="agefield__kidtext">
                        {fit === 'young' ? (
                          <Trans>
                            <b>
                              {kidName}, {kidAge} :
                            </b>{' '}
                            trop jeune, il ne sera pas proposé dans ses menus (autorisable sur la fiche).
                          </Trans>
                        ) : fit === 'ok' ? (
                          <Trans>
                            <b>
                              {kidName}, {kidAge} :
                            </b>{' '}
                            adapté.
                          </Trans>
                        ) : (
                          <Trans>
                            <b>{kidName} :</b> âge inconnu sur ce téléphone, il lui sera proposé.
                          </Trans>
                        )}
                      </span>
                    </div>
                  )
                })
              )}
            </div>
          </div>
        )}
      </fieldset>

      {/* Nombre de pots */}
      <div className="count">
        <span className="scan-label">
          <Trans>Combien de pots avec ce code ?</Trans>
        </span>
        <Stepper
          size="xl"
          value={units}
          onChange={setUnits}
          min={1}
          max={12}
          unit={(v) => i18n._(msg({ message: plural(v, { one: 'pot', other: 'pots' }) }))}
          label={t`Nombre de pots avec ce code`}
        />
        {countHint && <span className="count__hint">{countHint}</span>}
      </div>

      <AgeSheet
        open={ageSheet}
        productName={name.trim() || undefined}
        value={minAge}
        onClose={() => setAgeSheet(false)}
        onValidate={setMinAge}
      />

      <div className="scan-actions scan-actions--form">
        <Button
          size="xl"
          block
          onClick={save}
          disabled={missing}
          loading={saving}
          loadingLabel={t`Enregistrement…`}
          sub={sub}
        >
          <Trans>Enregistrer et ajouter {units}</Trans>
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
