import { createFileRoute, notFound, useBlocker, useNavigate, useRouter } from '@tanstack/react-router'
import { useMemo, useRef, useState } from 'react'
import type { I18n, MessageDescriptor } from '@lingui/core'
import { msg, plural } from '@lingui/core/macro'
import { Plural, Trans, useLingui } from '@lingui/react/macro'
import {
  dismissDuplicate,
  getProductDetail,
  mergeProducts,
  removeBarcode,
  saveProduct,
  deleteProduct,
} from '../server/products'
import {
  Button,
  CategorySelect,
  FieldLabel,
  Segmented,
  SLOT_OPTIONS,
  Stepper,
  TextField,
  Thumb,
  useToast,
} from '../components/ui'
import { BackLink } from '../components/Nav'
import { ConfirmSheet } from '../components/ConfirmSheet'
import { MergeSheet } from '../components/MergeSheet'
import type { MergeSide } from '../components/MergeSheet'
import { PhotoZoom } from '../components/PhotoZoom'
import { CodeSheet } from '../components/product/CodeSheet'
import { AgeCard } from '../components/product/AgeCard'
import type { CodeSheetMode } from '../components/product/CodeSheet'
import type { Rating } from '../db/schema'
import { ForKid, RatingChoices, useRatingChild } from '../components/rating/Rating'
import { RATING } from '../lib/ratings'
import { correctionIssueUrl } from '../lib/project'
import { buttonClass } from '../components/ui/Button'
import { formatBarcode } from '../lib/ean'
import { dayName, joinList } from '../lib/dates'
import { isNetworkError } from '../lib/errors'
import { normalizeUnitSize } from '../lib/suggest'
import { draftCategory, rebaseDraft } from '../lib/productDraft'
import type { ProductDraft } from '../lib/productDraft'

export type ProductFrom = 'menu' | 'stock' | 'scan'

export const Route = createFileRoute('/produit/$id')({
  validateSearch: (s: Record<string, unknown>): { from?: ProductFrom } =>
    s.from === 'menu' || s.from === 'stock' || s.from === 'scan' ? { from: s.from } : {},
  loader: async ({ params }) => {
    const detail = await getProductDetail({ data: { id: Number(params.id) } })
    if (!detail) throw notFound()
    return detail
  },
  component: ProductPage,
  notFoundComponent: () => (
    <div className="page">
      <h1 className="page__title">
        <Trans>Produit introuvable</Trans>
      </h1>
      <p className="page__subtitle">
        <Trans>Il a peut-être été supprimé ou fusionné avec un autre.</Trans>
      </p>
    </div>
  ),
})

type Detail = Awaited<ReturnType<typeof getProductDetail>> & {}

const BACK: Record<ProductFrom, { label: MessageDescriptor; to: '/' | '/stock' | '/scan' }> = {
  menu: { label: msg`Menu`, to: '/' },
  stock: { label: msg`Stock`, to: '/stock' },
  scan: { label: msg`Scanner`, to: '/scan' },
}

const FIELD_WORDS: Record<string, MessageDescriptor> = {
  name: msg`le nom`,
  brand: msg`la marque`,
  unitSize: msg`la contenance`,
  slot: msg`le créneau`,
  category: msg`la catégorie`,
  stock: msg`le stock`,
  units: msg`le nombre de pots d’un code-barres`,
  rating: msg`la note`,
  inMenus: msg`la proposition dans les menus`,
  minAge: msg`l’âge recommandé`,
  allowed: msg`l’autorisation malgré l’âge`,
}

function toDraft(d: NonNullable<Detail>): ProductDraft {
  return {
    name: d.product.name,
    brand: d.product.brand ?? '',
    unitSize: d.product.unitSize ?? '',
    slot: d.product.slot,
    category: d.product.category,
    stock: d.product.stock,
    units: Object.fromEntries(d.codes.map((c) => [c.code, c.unitsPerPack])),
    rating: d.product.rating,
    inMenus: d.product.inMenus,
    minAge: d.product.minAgeMonths ?? null,
    allowed: Object.fromEntries(d.ageAllowedFor.map((id) => [id, true])),
  }
}

function ProductPage() {
  const detail = Route.useLoaderData()
  const { from } = Route.useSearch()
  const { t, i18n } = useLingui()
  const back = BACK[from ?? 'stock']
  const backLabel = i18n._(back.label)
  const router = useRouter()
  const navigate = useNavigate()
  const toast = useToast()

  const original = useMemo(() => toDraft(detail), [detail])
  const [draft, setDraft] = useState(original)
  const [saving, setSaving] = useState(false)
  const [photo, setPhoto] = useState(false)
  const [codeSheet, setCodeSheet] = useState<CodeSheetMode | null>(null)
  const [removeCode, setRemoveCode] = useState<string | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [merge, setMerge] = useState<MergeSide | null>(null)
  const [busy, setBusy] = useState(false)
  // Plusieurs enfants : note et « Proposer dans les menus » de l'enfant courant
  const kid = useRatingChild()
  const kidName = kid?.name ?? ''
  // Passage en « Pas aimé » : proposer de le retirer des prochains menus
  const [askRemove, setAskRemove] = useState(false)

  // Fiche rechargée (enregistrement, code, fusion…) : le brouillon garde les
  // modifications en cours et suit le reste. Fait pendant le rendu, et non dans
  // un effet, pour que la barre d'enregistrement ne clignote pas.
  const [loaded, setLoaded] = useState({ id: detail.product.id, original })
  if (loaded.original !== original) {
    setLoaded({ id: detail.product.id, original })
    setDraft(loaded.id === detail.product.id ? rebaseDraft(draft, loaded.original, original) : original)
  }

  const effectiveCategory = draftCategory(draft)
  // Autorisations malgré l'âge modifiées, enfant par enfant
  const allowIds = new Set([...Object.keys(draft.allowed), ...Object.keys(original.allowed)].map(Number))
  const dirtyAllowed = [...allowIds].filter((id) => !!draft.allowed[id] !== !!original.allowed[id])
  // Contenance : forme canonique (« 200 g ») ; undefined = illisible
  const unitSizeValue = normalizeUnitSize(draft.unitSize)
  const unitSizeInvalid = unitSizeValue === undefined
  const dirty = {
    name: draft.name.trim() !== original.name,
    brand: draft.brand.trim() !== original.brand,
    unitSize: (unitSizeValue ?? '') !== original.unitSize,
    slot: draft.slot !== original.slot,
    category: effectiveCategory !== original.category && !(draft.slot !== original.slot && draft.slot === 'soir'),
    stock: draft.stock !== original.stock,
    units: detail.codes.some((c) => draft.units[c.code] !== c.unitsPerPack),
    rating: draft.rating !== original.rating,
    inMenus: draft.inMenus !== original.inMenus,
    minAge: draft.minAge !== original.minAge,
    allowed: dirtyAllowed.length > 0,
  }
  const dirtyCodes = new Set(detail.codes.filter((c) => draft.units[c.code] !== c.unitsPerPack).map((c) => c.code))
  const changeCount =
    (['name', 'brand', 'unitSize', 'slot', 'category', 'stock', 'rating', 'inMenus', 'minAge'] as const).filter((k) => dirty[k]).length +
    dirtyCodes.size +
    dirtyAllowed.length
  const isDirty = changeCount > 0
  const nameMissing = !draft.name.trim()
  // Enregistrement impossible : nom vide ou contenance illisible
  const blocked = nameMissing || unitSizeInvalid

  // Garde de sortie (navigation interne + fermeture de l'onglet) ; refs pour
  // lire l'état à jour, et laisser passer après une suppression.
  const dirtyRef = useRef(isDirty)
  dirtyRef.current = isDirty
  const leavingRef = useRef(false)
  const blocker = useBlocker({
    shouldBlockFn: ({ next }) =>
      !leavingRef.current && dirtyRef.current && next.pathname !== `/produit/${detail.product.id}`,
    enableBeforeUnload: () => !leavingRef.current && dirtyRef.current,
    withResolver: true,
  })

  const refresh = () => router.invalidate()

  const save = async () => {
    if (blocked) return false
    setSaving(true)
    try {
      await saveProduct({
        data: {
          productId: detail.product.id,
          // Seulement ce qui a changé : le reste a pu être modifié ailleurs
          // depuis l'ouverture de la fiche (pot scanné, note…)
          ...(dirty.name ? { name: draft.name } : {}),
          ...(dirty.brand ? { brand: draft.brand || null } : {}),
          ...(dirty.unitSize ? { unitSize: unitSizeValue ?? null } : {}),
          ...(dirty.slot || dirty.category ? { slot: draft.slot, category: effectiveCategory } : {}),
          ...(dirty.stock ? { stock: draft.stock } : {}),
          ...(dirtyCodes.size > 0
            ? { codes: [...dirtyCodes].map((code) => ({ code, unitsPerPack: draft.units[code] })) }
            : {}),
          ...(dirty.rating ? { rating: draft.rating } : {}),
          ...(dirty.inMenus ? { inMenus: draft.inMenus } : {}),
          ...(dirty.minAge ? { minAgeMonths: draft.minAge } : {}),
          ...(dirtyAllowed.length > 0
            ? { ageAllowed: dirtyAllowed.map((childId) => ({ childId, allowed: !!draft.allowed[childId] })) }
            : {}),
        },
      })
      await refresh()
      toast({ kind: 'succes', message: t`✓ Enregistré` })
      return true
    } catch (e) {
      toast({
        kind: 'erreur',
        message: isNetworkError(e) ? t`Pas de connexion` : t`Les changements n'ont pas pu être enregistrés`,
        action: { label: t`Réessayer`, onClick: () => void save() },
      })
      return false
    } finally {
      setSaving(false)
    }
  }

  const cancel = () => {
    setDraft(toDraft(detail))
    setAskRemove(false)
  }

  const pickRating = (r: Rating) => {
    // toucher la note choisie l'enlève
    const next = draft.rating === r ? null : r
    setDraft({ ...draft, rating: next })
    setAskRemove(next === 'pas_aime' && draft.inMenus)
  }

  // Actions immédiates (hors brouillon)
  const immediate = async (fn: () => Promise<unknown>, success: string, failure: string) => {
    setBusy(true)
    try {
      await fn()
      await refresh()
      toast({ kind: 'succes', message: `✓ ${success}` })
      return true
    } catch (e) {
      toast({ kind: 'erreur', message: isNetworkError(e) ? t`Pas de connexion` : failure })
      return false
    } finally {
      setBusy(false)
    }
  }

  const openMerge = async (other: { id: number }) => {
    setCodeSheet(null)
    // Les codes de l'autre produit ne sont pas connus ici : la fiche les
    // charge pour afficher la confirmation complète.
    try {
      const o = await getProductDetail({ data: { id: other.id } })
      if (!o) return
      setMerge({ id: o.product.id, name: o.product.name, imageUrl: o.product.imageUrl, stock: o.product.stock, codes: o.codes })
    } catch (e) {
      toast({ kind: 'erreur', message: isNetworkError(e) ? t`Pas de connexion` : t`La fusion n'a pas pu être faite` })
    }
  }

  const p = detail.product
  // Menus de la semaine de tous les enfants ; s'il y en a plusieurs, chaque
  // case porte le prénom (« Lou · dimanche midi »), l'enfant courant d'abord.
  const menuSlots = kid
    ? [...detail.menuSlots].sort((a, b) => Number(b.childId === detail.childId) - Number(a.childId === detail.childId))
    : detail.menuSlots
  const menuItems = menuSlots.map((m) => {
    const day = dayName(i18n, m.day)
    const slotLabel = m.slot === 'soir' ? t`${day} soir` : t`${day} midi`
    const childName = m.childName
    const label = kid ? t`${childName} · ${slotLabel}` : slotLabel.replace(/^./, (c) => c.toLocaleUpperCase(i18n.locale))
    return { key: `${m.childId}-${m.day}-${m.slot}`, label }
  })
  const menuLabels = menuItems.map((m) => m.label)
  const changedWords = joinList(
    i18n,
    (['name', 'brand', 'unitSize', 'slot', 'category', 'stock', 'units', 'minAge', 'allowed', 'rating', 'inMenus'] as const)
      .filter((k) => dirty[k])
      .map((k) => i18n._(FIELD_WORDS[k])),
  )
  const saveLabel = nameMissing
    ? t`Le nom est obligatoire`
    : unitSizeInvalid
      ? t`Contenance illisible`
      : i18n._(
        msg({
          message: plural(changeCount, {
            one: '# modification non enregistrée',
            other: '# modifications non enregistrées',
          }),
        }),
      )
  const productName = p.name
  const codeCount = detail.codes.length
  const removedCode = removeCode ? formatBarcode(removeCode) : ''
  const productStock = p.stock
  // Contenance affichée : celle du brouillon si elle est lisible
  const unitSize = unitSizeValue ?? null
  const originalStock = original.stock
  const ratingBefore = original.rating ? i18n._(RATING[original.rating].label) : t`pas de note`
  const ratingPrefix = dirty.rating ? t`Avant : ${ratingBefore}.` : draft.rating ? '' : t`Pas encore noté.`

  const thisSide: MergeSide = {
    id: p.id,
    name: p.name,
    imageUrl: p.imageUrl,
    stock: p.stock,
    codes: detail.codes,
  }

  return (
    <div className={`product${isDirty ? ' is-dirty' : ''}`}>
      {/* Barre d'enregistrement (ordinateur : en haut, sous la navigation) */}
      <div className={`savebar${isDirty ? ' is-visible' : ''}`} role="region" aria-label={t`Changements non enregistrés`}>
        <BackLink label={backLabel} onClick={() => void navigate({ to: back.to })} />
        <span className="savebar__label" aria-live="polite">
          {saveLabel}
        </span>
        <div className="savebar__actions">
          <Button variant="secondary" className="savebar__cancel" onClick={cancel} disabled={saving}>
            <Trans>Annuler</Trans>
          </Button>
          <Button className="savebar__save" onClick={() => void save()} disabled={blocked} loading={saving} loadingLabel={t`Enregistrement…`}>
            <Trans>Enregistrer</Trans>
          </Button>
        </div>
      </div>

      <div className="product__top">
        <BackLink label={backLabel} onClick={() => void navigate({ to: back.to })} />
        <span className="product__kicker">
          <Trans>Fiche produit</Trans>
        </span>
      </div>

      <div className="product__grid">
        <div className="product__col product__col--left">
          {/* En-tête : photo, nom, marque */}
          <section className="product__head">
            <div className="product__photo">
              {p.imageUrl ? (
                <Thumb src={p.imageUrl} alt={p.name} size={104} full onZoom={() => setPhoto(true)} zoomLabel={t`Agrandir la photo de ${productName}`} />
              ) : (
                <Thumb src={null} alt={p.name} size={104} />
              )}
            </div>
            <div className="product__names">
              <TextField
                big
                label={t`Nom`}
                value={draft.name}
                maxLength={120}
                placeholder={t`Nom inscrit sur le pot`}
                modified={dirty.name}
                error={nameMissing ? t`Open Food Facts n'a pas de nom : recopie celui de l'étiquette.` : undefined}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              />
              <TextField
                label={t`Marque`}
                value={draft.brand}
                maxLength={120}
                placeholder={t`Marque`}
                modified={dirty.brand}
                onChange={(e) => setDraft({ ...draft, brand: e.target.value })}
              />
              <TextField
                label={t`Contenance d'un pot`}
                value={draft.unitSize}
                placeholder={t`Ex. 200 g`}
                inputMode="decimal"
                modified={dirty.unitSize}
                error={unitSizeInvalid ? t`Écris par exemple « 200 g » ou « 190 ml ».` : undefined}
                onChange={(e) => setDraft({ ...draft, unitSize: e.target.value })}
                onBlur={() => unitSizeValue && setDraft((d) => ({ ...d, unitSize: unitSizeValue }))}
              />
            </div>
          </section>

          {/* Classement */}
          <section className="pcard">
            <div className="pcard__head">
              <h2 className="pcard__title">
                <Trans>Classement</Trans>
              </h2>
              {(dirty.slot || dirty.category) && (
                <span className="field__modified">
                  <Trans>● modifié</Trans>
                </span>
              )}
            </div>
            <Segmented
              options={SLOT_OPTIONS}
              value={draft.slot}
              label={t`Créneau`}
              modified={dirty.slot}
              onChange={(slot) => setDraft({ ...draft, slot })}
            />
            <CategorySelect
              value={effectiveCategory}
              locked={draft.slot === 'soir'}
              modified={dirty.category}
              onChange={(category) => setDraft({ ...draft, category })}
            />
            {draft.slot === 'soir' && (
              <p className="pcard__help">
                <Trans>Les pots du soir sont toujours végétariens : la catégorie suit le créneau.</Trans>
              </p>
            )}
          </section>

          {/* Âge recommandé (brouillon) : situation de chaque enfant */}
          <AgeCard
            productName={p.name}
            value={draft.minAge}
            allowed={draft.allowed}
            modified={dirty.minAge || dirty.allowed}
            ageModified={dirty.minAge}
            onChange={(minAge) => setDraft((d) => ({ ...d, minAge }))}
            onAllow={(childId, allowed) => setDraft((d) => ({ ...d, allowed: { ...d.allowed, [childId]: allowed } }))}
          />

          {/* Il a aimé ? (brouillon) */}
          <section className="pcard">
            <div className={`pcard__head${kid ? ' pcard__head--kid' : ''}`}>
              <h2 className="pcard__title">
                <Trans>Il a aimé ?</Trans>
              </h2>
              {dirty.rating && (
                <span className="field__modified">
                  <Trans>● modifié</Trans>
                </span>
              )}
              {kid && <ForKid child={kid} />}
            </div>
            <RatingChoices
              value={draft.rating}
              onChange={pickRating}
              muted
              label={kid ? t`Note de ${kidName} pour ce pot` : t`Note du pot`}
            />
            <p className="pcard__help">
              {ratingPrefix && `${ratingPrefix} `}
              {kid ? (
                <>
                  {draft.rating && (
                    <>
                      <Trans>Touche la note choisie pour l’enlever.</Trans>{' '}
                    </>
                  )}
                  <Trans>Note de {kidName}. Change d'enfant en haut du menu pour noter pour un autre.</Trans>
                </>
              ) : draft.rating ? (
                <Trans>Touche la note choisie pour l’enlever.</Trans>
              ) : (
                <Trans>La note vaut pour ce pot partout.</Trans>
              )}
            </p>
            {askRemove && draft.rating === 'pas_aime' && draft.inMenus && (
              <div className="rremove" role="status">
                <span>
                  {kid ? (
                    <Trans>
                      <b>{kidName} n'aime pas ce pot.</b> Le retirer de ses prochains menus ? Il reste en stock, tu pourras
                      toujours le choisir à la main.
                    </Trans>
                  ) : (
                    <Trans>
                      <b>Il n'aime pas ce pot.</b> Le retirer des prochains menus ? Il reste en stock, tu pourras toujours le
                      choisir à la main.
                    </Trans>
                  )}
                </span>
                <div className="rremove__actions">
                  <Button
                    variant="danger-solid"
                    size="sm"
                    onClick={() => {
                      setDraft({ ...draft, inMenus: false })
                      setAskRemove(false)
                    }}
                  >
                    <Trans>Ne plus le proposer</Trans>
                  </Button>
                  <Button variant="secondary" size="sm" className="rremove__keep" onClick={() => setAskRemove(false)}>
                    <Trans>Le garder</Trans>
                  </Button>
                </div>
              </div>
            )}
          </section>

          {/* Proposer dans les menus (brouillon) */}
          <section className={`pcard pcard--switch${dirty.inMenus ? ' is-modified' : ''}`}>
            <button
              type="button"
              role="switch"
              aria-checked={draft.inMenus}
              className="switchrow"
              onClick={() => setDraft({ ...draft, inMenus: !draft.inMenus })}
            >
              <span className="switchrow__text">
                <span className="switchrow__title">
                  {kid ? <Trans>Proposer dans les menus de {kidName}</Trans> : <Trans>Proposer dans les menus</Trans>}
                  {dirty.inMenus && (
                    <span className="field__modified">
                      {' '}
                      <Trans>● modifié</Trans>
                    </span>
                  )}
                </span>
                <span className="switchrow__help">
                  {kid ? (
                    <Trans>Désactivé : jamais tiré au sort pour {kidName}, mais toujours disponible en remplacement.</Trans>
                  ) : (
                    <Trans>Désactivé : jamais tiré au sort, mais toujours disponible en remplacement.</Trans>
                  )}
                </span>
              </span>
              <span className="switch" aria-hidden="true">
                <span className="switch__knob" />
              </span>
            </button>
          </section>
        </div>

        <div className="product__col product__col--right">
          <div className="product__pair">
            {/* Stock */}
            <section className="pcard">
              <FieldLabel modified={dirty.stock} modifiedNote={t`avant : ${originalStock}`}>
                <span className="pcard__title">
                  <Trans>En stock</Trans>
                </span>
              </FieldLabel>
              <Stepper
                size="xl"
                editable
                value={draft.stock}
                onChange={(stock) => setDraft({ ...draft, stock })}
                min={0}
                max={999}
                unit={(v) => i18n._(msg({ message: plural(v, { one: 'pot', other: 'pots' }) }))}
                modified={dirty.stock}
                label={t`Pots en stock`}
              />
              <p className="pcard__help">
                {unitSize ? <Trans>1 pot = {unitSize}.</Trans> : <Trans>Contenance inconnue.</Trans>}{' '}
                <span className="product__tip">
                  <Trans>Touche le nombre pour le taper (après un inventaire).</Trans>
                </span>
              </p>
            </section>

            {/* Dans le menu + doublons (ordinateur : même colonne) */}
            <div className="product__stack">
              {menuLabels.length > 0 && (
                <section className="pcard">
                  <h2 className="pcard__title">
                    {kid ? <Trans>Dans les menus de la semaine</Trans> : <Trans>Dans le menu de la semaine</Trans>}
                  </h2>
                  <div className="chips">
                    {menuItems.map((m) => (
                      <span className="chip" key={m.key}>
                        {m.label}
                      </span>
                    ))}
                  </div>
                </section>
              )}
              <section className="pcard">
                <h2 className="pcard__title">
                  <Trans>Même produit ailleurs ?</Trans>
                </h2>
                {detail.duplicates.length === 0 ? (
                  <p className="pcard__muted">
                    <Trans>Aucun doublon repéré.</Trans>
                  </p>
                ) : (
                  detail.duplicates.map((d) => {
                    const dupStock = d.stock
                    const codeTail = d.otherCode.slice(-6)
                    const dupMeta = [
                      d.brand,
                      t`${dupStock} en stock`,
                      d.via === 'ean' ? t`code voisin (…${codeTail})` : t`nom très proche`,
                    ]
                      .filter(Boolean)
                      .join(' · ')
                    return (
                      <div className="dupbox" key={d.productId}>
                        <div className="dupbox__head">
                          <Thumb src={d.imageUrl} alt={d.name} size={44} />
                          <div className="dupbox__text">
                            <span className="dupbox__name">« {d.name} »</span>
                            <span className="dupbox__meta">{dupMeta}</span>
                          </div>
                        </div>
                        <div className="dupbox__actions">
                          <Button variant="confirm" size="sm" onClick={() => void openMerge({ id: d.productId })} disabled={busy}>
                            <Trans>Fusionner</Trans>
                          </Button>
                          <Button
                            variant="secondary"
                            size="sm"
                            disabled={busy}
                            onClick={() =>
                              void immediate(
                                () => dismissDuplicate({ data: { productA: p.id, productB: d.productId } }),
                                t`Ne sera plus proposé`,
                                t`Le refus n'a pas pu être enregistré`,
                              )
                            }
                          >
                            <Trans>Pas le même</Trans>
                          </Button>
                        </div>
                      </div>
                    )
                  })
                )}
              </section>
            </div>
          </div>

          {/* Codes-barres */}
          <section className="pcard pcard--codes">
            <div className="pcard__head">
              <h2 className="pcard__title">
                <Trans>Codes-barres</Trans>
              </h2>
              <span className="pcard__sub">
                {codeCount === 0 ? (
                  <Trans>aucun code</Trans>
                ) : (
                  <Plural value={codeCount} one="# code" other="# codes · 1 produit" />
                )}
              </span>
              <button type="button" className="codes__add-desk" onClick={() => setCodeSheet({ kind: 'add' })}>
                <Trans>+ Ajouter un code-barres</Trans>
              </button>
            </div>
            {detail.codes.map((c) => {
              const units = draft.units[c.code] ?? c.unitsPerPack
              const packSize = c.unitsPerPack
              const formatted = formatBarcode(c.code)
              return (
                <div className="coderow" key={c.code}>
                  <span className="coderow__kind">{packSize > 1 ? t`Pack de ${packSize}` : t`Pot unitaire`}</span>
                  <span className="coderow__code">{formatted}</span>
                  <div className="coderow__units">
                    <Stepper
                      value={units}
                      onChange={(v) => setDraft({ ...draft, units: { ...draft.units, [c.code]: v } })}
                      min={1}
                      max={12}
                      prefix="×"
                      modified={dirtyCodes.has(c.code)}
                      label={t`Pots avec le code ${formatted}`}
                    />
                  </div>
                  <div className="coderow__actions">
                    <Button variant="link" size="sm" onClick={() => setCodeSheet({ kind: 'edit', code: c.code, units: c.unitsPerPack })}>
                      <Trans>Modifier</Trans>
                    </Button>
                    <Button
                      variant="link"
                      size="sm"
                      onClick={() => setCodeSheet({ kind: 'edit', code: c.code, units: c.unitsPerPack, rescan: true })}
                    >
                      <Trans>Rescanner</Trans>
                    </Button>
                    <Button variant="link" size="sm" className="coderow__remove" onClick={() => setRemoveCode(c.code)}>
                      <Trans>Retirer</Trans>
                    </Button>
                  </div>
                </div>
              )
            })}
            <button type="button" className="codes__add" onClick={() => setCodeSheet({ kind: 'add' })}>
              <span className="codes__plus" aria-hidden="true">
                +
              </span>
              <Trans>
                Ajouter un code-barres <span className="codes__ex">(ex. celui du pack)</span>
              </Trans>
            </button>
          </section>

          {/* Base partagée : proposer une correction */}
          <section className="pcard">
            <h2 className="pcard__title">
              <Trans>Base partagée</Trans>
            </h2>
            <p className="pcard__help">
              <Trans>
                Open Food Facts se trompait sur ce pot ? Propose ta correction : une fois relue, elle aidera les autres
                parents qui utilisent Repas Bébé.
              </Trans>
            </p>
            <a
              className={buttonClass('secondary', 'sm', false, 'pcard__cta')}
              href={correctionIssueUrl({ codes: detail.codes.map((c) => ({ code: c.code, units: c.unitsPerPack })), name: p.name, brand: p.brand, unitSize: p.unitSize, minAgeMonths: p.minAgeMonths })}
              target="_blank"
              rel="noreferrer"
            >
              <Trans>Proposer une correction</Trans>
            </a>
          </section>

          {/* Zone de danger */}
          <section className="danger">
            <Button variant="danger" block onClick={() => setConfirmDelete(true)}>
              <Trans>Supprimer le produit</Trans>
            </Button>
            <span className="danger__note">
              <Trans>Supprime aussi ses codes-barres.</Trans>
            </span>
          </section>
        </div>
      </div>

      {/* ---------- Feuilles ---------- */}
      <PhotoZoom
        open={photo}
        src={p.imageUrl}
        title={p.name}
        meta={[p.brand, p.unitSize, t`${productStock} en stock`].filter(Boolean).join(' · ')}
        onClose={() => setPhoto(false)}
      />

      <CodeSheet
        mode={codeSheet}
        productId={p.id}
        productName={p.name}
        onClose={() => setCodeSheet(null)}
        onDone={(message) => {
          setCodeSheet(null)
          void refresh()
          toast({ kind: 'succes', message: `✓ ${message}` })
        }}
        onMergeRequest={(other) => void openMerge(other)}
      />

      {/* F6 : retirer un code (le dernier : avertissement) */}
      <ConfirmSheet
        open={removeCode !== null}
        title={codeCount <= 1 ? t`Retirer le dernier code-barres ?` : t`Retirer ce code-barres ?`}
        cancelLabel={t`Garder`}
        confirmLabel={t`Retirer le code`}
        confirmVariant="danger-solid"
        loading={busy}
        onClose={() => setRemoveCode(null)}
        onConfirm={async () => {
          const code = removeCode!
          const ok = await immediate(
            () => removeBarcode({ data: { productId: p.id, code } }),
            t`Code-barres retiré`,
            t`Le code n'a pas pu être retiré`,
          )
          if (ok) setRemoveCode(null)
        }}
      >
        <p className="sheet__text">
          {codeCount <= 1 ? (
            <Trans>
              Sans code-barres, « {productName} » ne pourra plus être scanné. Son stock et sa place dans le menu restent.
            </Trans>
          ) : (
            <Trans>Le code {removedCode} ne sera plus reconnu au scan. Le stock ne change pas.</Trans>
          )}
        </p>
      </ConfirmSheet>

      {/* F7 : supprimer le produit */}
      <ConfirmSheet
        open={confirmDelete}
        title={t`Supprimer « ${productName} » ?`}
        confirmLabel={t`Supprimer`}
        confirmVariant="danger-solid"
        loading={busy}
        onClose={() => setConfirmDelete(false)}
        onConfirm={async () => {
          setBusy(true)
          try {
            await deleteProduct({ data: { productId: p.id } })
            setConfirmDelete(false)
            leavingRef.current = true // produit supprimé : plus de brouillon à protéger
            toast({ kind: 'neutre', message: t`« ${productName} » supprimé` })
            await navigate({ to: '/stock' })
          } catch (e) {
            toast({ kind: 'erreur', message: isNetworkError(e) ? t`Pas de connexion` : t`Le produit n'a pas pu être supprimé` })
          } finally {
            setBusy(false)
          }
        }}
      >
        <p className="sheet__text">
          {deleteConsequences(i18n, codeCount, p.stock, menuLabels)} <Trans>C’est définitif.</Trans>
        </p>
      </ConfirmSheet>

      {/* Fusion (doublon ou code déjà utilisé) : ce produit est conservé */}
      <MergeSheet
        keep={merge ? thisSide : null}
        drop={merge}
        loading={busy}
        onClose={() => setMerge(null)}
        onConfirm={async () => {
          const dropId = merge!.id
          const ok = await immediate(
            () => mergeProducts({ data: { keepId: p.id, dropId } }),
            t`Produits fusionnés`,
            t`La fusion n'a pas pu être faite`,
          )
          if (ok) setMerge(null)
        }}
      />

      {/* F8 : quitter avec des changements */}
      <ConfirmSheet
        open={blocker.status === 'blocked'}
        title={t`Enregistrer avant de partir ?`}
        cancelLabel={t`Quitter sans enregistrer`}
        confirmLabel={t`Enregistrer`}
        loading={saving}
        onClose={() => blocker.reset?.()}
        onCancel={() => blocker.proceed?.()}
        onConfirm={async () => {
          if (await save()) blocker.proceed?.()
          else blocker.reset?.()
        }}
      >
        <p className="sheet__text">
          <Trans>Tu as changé {changedWords} de ce pot. Si tu quittes maintenant, ces changements seront perdus.</Trans>
        </p>
      </ConfirmSheet>
    </div>
  )
}

function deleteConsequences(i18n: I18n, codes: number, stock: number, menu: string[]): string {
  const first =
    codes === 0
      ? i18n._(
          msg({
            message: plural(stock, {
              one: 'Ses # pot en stock seront effacés.',
              other: 'Ses # pots en stock seront effacés.',
            }),
          }),
        )
      : codes === 1
        ? i18n._(
            msg({
              message: plural(stock, {
                one: 'Ses code-barres et ses # pot en stock seront effacés.',
                other: 'Ses code-barres et ses # pots en stock seront effacés.',
              }),
            }),
          )
        : i18n._(
            msg({
              message: plural(stock, {
                one: `Ses ${codes} codes-barres et ses # pot en stock seront effacés.`,
                other: `Ses ${codes} codes-barres et ses # pots en stock seront effacés.`,
              }),
            }),
          )
  if (menu.length === 0) return first
  const cells = joinList(i18n, menu)
  const menuText =
    menu.length > 1
      ? i18n._(msg`Les cases ${cells} du menu seront vidées.`)
      : i18n._(msg`La case ${cells} du menu sera vidée.`)
  return `${first} ${menuText}`
}
