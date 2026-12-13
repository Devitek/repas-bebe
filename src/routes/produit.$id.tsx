import { createFileRoute, notFound, useBlocker, useNavigate, useRouter } from '@tanstack/react-router'
import { useEffect, useMemo, useRef, useState } from 'react'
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
import type { CodeSheetMode } from '../components/product/CodeSheet'
import type { Category, Rating } from '../db/schema'
import { RatingChoices } from '../components/rating/Rating'
import { RATING } from '../lib/ratings'
import { correctionIssueUrl } from '../lib/project'
import { buttonClass } from '../components/ui/Button'
import { formatBarcode } from '../lib/ean'
import { dayName, joinFr } from '../lib/dates'
import { isNetworkError } from '../lib/errors'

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
      <h1 className="page__title">Produit introuvable</h1>
      <p className="page__subtitle">Il a peut-être été supprimé ou fusionné avec un autre.</p>
    </div>
  ),
})

type Detail = Awaited<ReturnType<typeof getProductDetail>> & {}
type Draft = {
  name: string
  brand: string
  slot: 'midi' | 'soir'
  category: Category
  stock: number
  units: Record<string, number>
  rating: Rating | null
  inMenus: boolean
}

const BACK: Record<ProductFrom, { label: string; to: '/' | '/stock' | '/scan' }> = {
  menu: { label: 'Menu', to: '/' },
  stock: { label: 'Stock', to: '/stock' },
  scan: { label: 'Scanner', to: '/scan' },
}

const FIELD_WORDS: Record<string, string> = {
  name: 'le nom',
  brand: 'la marque',
  slot: 'le créneau',
  category: 'la catégorie',
  stock: 'le stock',
  units: 'le nombre de pots d’un code-barres',
  rating: 'la note',
  inMenus: 'la proposition dans les menus',
}

function toDraft(d: NonNullable<Detail>): Draft {
  return {
    name: d.product.name,
    brand: d.product.brand ?? '',
    slot: d.product.slot,
    category: d.product.category,
    stock: d.product.stock,
    units: Object.fromEntries(d.codes.map((c) => [c.code, c.unitsPerPack])),
    rating: d.product.rating,
    inMenus: d.product.inMenus,
  }
}

function ProductPage() {
  const detail = Route.useLoaderData()
  const { from } = Route.useSearch()
  const back = BACK[from ?? 'stock']
  const router = useRouter()
  const navigate = useNavigate()
  const toast = useToast()

  const original = useMemo(() => toDraft(detail), [detail])
  const [draft, setDraft] = useState<Draft>(original)
  const [saving, setSaving] = useState(false)
  const [photo, setPhoto] = useState(false)
  const [codeSheet, setCodeSheet] = useState<CodeSheetMode | null>(null)
  const [removeCode, setRemoveCode] = useState<string | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [merge, setMerge] = useState<MergeSide | null>(null)
  const [busy, setBusy] = useState(false)
  // Passage en « Pas aimé » : proposer de le retirer des prochains menus
  const [askRemove, setAskRemove] = useState(false)

  // Après une action immédiate (code, fusion…), on recharge la fiche en
  // gardant les modifications du brouillon encore applicables.
  useEffect(() => {
    setDraft((d) => ({
      ...d,
      units: Object.fromEntries(detail.codes.map((c) => [c.code, d.units[c.code] ?? c.unitsPerPack])),
    }))
  }, [detail])

  // Le soir force la catégorie Végétarien
  const effectiveCategory: Category = draft.slot === 'soir' ? 'vege' : draft.category
  const dirty = {
    name: draft.name.trim() !== original.name,
    brand: draft.brand.trim() !== original.brand,
    slot: draft.slot !== original.slot,
    category: effectiveCategory !== original.category && !(draft.slot !== original.slot && draft.slot === 'soir'),
    stock: draft.stock !== original.stock,
    units: detail.codes.some((c) => draft.units[c.code] !== c.unitsPerPack),
    rating: draft.rating !== original.rating,
    inMenus: draft.inMenus !== original.inMenus,
  }
  const dirtyCodes = new Set(detail.codes.filter((c) => draft.units[c.code] !== c.unitsPerPack).map((c) => c.code))
  const changeCount =
    (['name', 'brand', 'slot', 'category', 'stock', 'rating', 'inMenus'] as const).filter((k) => dirty[k]).length + dirtyCodes.size
  const isDirty = changeCount > 0
  const nameMissing = !draft.name.trim()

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
    if (nameMissing) return false
    setSaving(true)
    try {
      await saveProduct({
        data: {
          productId: detail.product.id,
          name: draft.name,
          brand: draft.brand || null,
          slot: draft.slot,
          category: effectiveCategory,
          stock: draft.stock,
          codes: detail.codes.map((c) => ({ code: c.code, unitsPerPack: draft.units[c.code] ?? c.unitsPerPack })),
          rating: draft.rating,
          inMenus: draft.inMenus,
        },
      })
      await refresh()
      toast({ kind: 'succes', message: '✓ Enregistré' })
      return true
    } catch (e) {
      toast({
        kind: 'erreur',
        message: isNetworkError(e) ? 'Pas de connexion' : "Les changements n'ont pas pu être enregistrés",
        action: { label: 'Réessayer', onClick: () => void save() },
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
      toast({ kind: 'erreur', message: isNetworkError(e) ? 'Pas de connexion' : failure })
      return false
    } finally {
      setBusy(false)
    }
  }

  const openMerge = (other: { id: number; name: string; imageUrl?: string | null; stock?: number }) => {
    setCodeSheet(null)
    // Les codes de l'autre produit ne sont pas connus ici : la fiche les
    // charge pour afficher la confirmation complète.
    void getProductDetail({ data: { id: other.id } }).then((o) => {
      if (!o) return
      setMerge({ id: o.product.id, name: o.product.name, imageUrl: o.product.imageUrl, stock: o.product.stock, codes: o.codes })
    })
  }

  const p = detail.product
  const menuLabels = detail.menuSlots.map((m) => `${dayName(m.day)} ${m.slot}`.replace(/^./, (c) => c.toUpperCase()))
  const changedWords = joinFr(
    [
      dirty.name && FIELD_WORDS.name,
      dirty.brand && FIELD_WORDS.brand,
      dirty.slot && FIELD_WORDS.slot,
      dirty.category && FIELD_WORDS.category,
      dirty.stock && FIELD_WORDS.stock,
      dirty.units && FIELD_WORDS.units,
      dirty.rating && FIELD_WORDS.rating,
      dirty.inMenus && FIELD_WORDS.inMenus,
    ].filter(Boolean) as string[],
  )
  const saveLabel = nameMissing
    ? 'Le nom est obligatoire'
    : `${changeCount} modification${changeCount > 1 ? 's' : ''} non enregistrée${changeCount > 1 ? 's' : ''}`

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
      <div className={`savebar${isDirty ? ' is-visible' : ''}`} role="region" aria-label="Changements non enregistrés">
        <BackLink label={back.label} onClick={() => void navigate({ to: back.to })} />
        <span className="savebar__label" aria-live="polite">
          {saveLabel}
        </span>
        <div className="savebar__actions">
          <Button variant="secondary" className="savebar__cancel" onClick={cancel} disabled={saving}>
            Annuler
          </Button>
          <Button className="savebar__save" onClick={() => void save()} disabled={nameMissing} loading={saving} loadingLabel="Enregistrement…">
            Enregistrer
          </Button>
        </div>
      </div>

      <div className="product__top">
        <BackLink label={back.label} onClick={() => void navigate({ to: back.to })} />
        <span className="product__kicker">Fiche produit</span>
      </div>

      <div className="product__grid">
        <div className="product__col product__col--left">
          {/* En-tête : photo, nom, marque */}
          <section className="product__head">
            <div className="product__photo">
              {p.imageUrl ? (
                <Thumb src={p.imageUrl} alt={p.name} size={104} full onZoom={() => setPhoto(true)} zoomLabel={`Agrandir la photo de ${p.name}`} />
              ) : (
                <Thumb src={null} alt={p.name} size={104} />
              )}
            </div>
            <div className="product__names">
              <TextField
                big
                label="Nom"
                value={draft.name}
                placeholder="Nom inscrit sur le pot"
                modified={dirty.name}
                error={nameMissing ? "Open Food Facts n'a pas de nom : recopie celui de l'étiquette." : undefined}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              />
              <TextField
                label="Marque"
                value={draft.brand}
                placeholder="Marque"
                modified={dirty.brand}
                onChange={(e) => setDraft({ ...draft, brand: e.target.value })}
              />
            </div>
          </section>

          {/* Classement */}
          <section className="pcard">
            <div className="pcard__head">
              <h2 className="pcard__title">Classement</h2>
              {(dirty.slot || dirty.category) && <span className="field__modified">● modifié</span>}
            </div>
            <Segmented
              options={SLOT_OPTIONS}
              value={draft.slot}
              label="Créneau"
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
              <p className="pcard__help">Les pots du soir sont toujours végétariens : la catégorie suit le créneau.</p>
            )}
          </section>

          {/* Il a aimé ? (brouillon) */}
          <section className="pcard">
            <div className="pcard__head">
              <h2 className="pcard__title">Il a aimé ?</h2>
              {dirty.rating && <span className="field__modified">● modifié</span>}
            </div>
            <RatingChoices value={draft.rating} onChange={pickRating} muted label="Note du pot" />
            <p className="pcard__help">
              {dirty.rating
                ? `Avant : ${original.rating ? RATING[original.rating].label : 'pas de note'}. `
                : draft.rating
                  ? ''
                  : 'Pas encore noté. '}
              {draft.rating ? 'Touche la note choisie pour l’enlever.' : 'La note vaut pour ce pot partout.'}
            </p>
            {askRemove && draft.rating === 'pas_aime' && draft.inMenus && (
              <div className="rremove" role="status">
                <span>
                  <b>Il n'aime pas ce pot.</b> Le retirer des prochains menus ? Il reste en stock, tu pourras toujours le
                  choisir à la main.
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
                    Ne plus le proposer
                  </Button>
                  <Button variant="secondary" size="sm" className="rremove__keep" onClick={() => setAskRemove(false)}>
                    Le garder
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
                  Proposer dans les menus
                  {dirty.inMenus && <span className="field__modified"> ● modifié</span>}
                </span>
                <span className="switchrow__help">
                  Désactivé : jamais tiré au sort, mais toujours disponible en remplacement.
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
              <FieldLabel modified={dirty.stock} modifiedNote={`avant : ${original.stock}`}>
                <span className="pcard__title">En stock</span>
              </FieldLabel>
              <Stepper
                size="xl"
                editable
                value={draft.stock}
                onChange={(stock) => setDraft({ ...draft, stock })}
                min={0}
                max={999}
                unit={(v) => (v > 1 ? 'pots' : 'pot')}
                modified={dirty.stock}
                label="Pots en stock"
              />
              <p className="pcard__help">
                {p.unitSize ? `1 pot = ${p.unitSize}.` : 'Contenance inconnue.'}{' '}
                <span className="product__tip">Touche le nombre pour le taper (après un inventaire).</span>
              </p>
            </section>

            {/* Dans le menu + doublons (ordinateur : même colonne) */}
            <div className="product__stack">
              {menuLabels.length > 0 && (
                <section className="pcard">
                  <h2 className="pcard__title">Dans le menu de la semaine</h2>
                  <div className="chips">
                    {menuLabels.map((l) => (
                      <span className="chip" key={l}>
                        {l}
                      </span>
                    ))}
                  </div>
                </section>
              )}
              <section className="pcard">
                <h2 className="pcard__title">Même produit ailleurs ?</h2>
                {detail.duplicates.length === 0 ? (
                  <p className="pcard__muted">Aucun doublon repéré.</p>
                ) : (
                  detail.duplicates.map((d) => (
                    <div className="dupbox" key={d.productId}>
                      <div className="dupbox__head">
                        <Thumb src={d.imageUrl} alt={d.name} size={44} />
                        <div className="dupbox__text">
                          <span className="dupbox__name">« {d.name} »</span>
                          <span className="dupbox__meta">
                            {[d.brand, `${d.stock} en stock`, d.via === 'ean' ? `code voisin (…${d.otherCode.slice(-6)})` : 'nom très proche']
                              .filter(Boolean)
                              .join(' · ')}
                          </span>
                        </div>
                      </div>
                      <div className="dupbox__actions">
                        <Button variant="confirm" size="sm" onClick={() => openMerge({ id: d.productId, name: d.name })} disabled={busy}>
                          Fusionner
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          disabled={busy}
                          onClick={() =>
                            void immediate(
                              () => dismissDuplicate({ data: { productA: p.id, productB: d.productId } }),
                              'Ne sera plus proposé',
                              "Le refus n'a pas pu être enregistré",
                            )
                          }
                        >
                          Pas le même
                        </Button>
                      </div>
                    </div>
                  ))
                )}
              </section>
            </div>
          </div>

          {/* Codes-barres */}
          <section className="pcard pcard--codes">
            <div className="pcard__head">
              <h2 className="pcard__title">Codes-barres</h2>
              <span className="pcard__sub">
                {detail.codes.length === 0
                  ? 'aucun code'
                  : detail.codes.length === 1
                    ? '1 code'
                    : `${detail.codes.length} codes · 1 produit`}
              </span>
              <button type="button" className="codes__add-desk" onClick={() => setCodeSheet({ kind: 'add' })}>
                + Ajouter un code-barres
              </button>
            </div>
            {detail.codes.map((c) => {
              const units = draft.units[c.code] ?? c.unitsPerPack
              return (
                <div className="coderow" key={c.code}>
                  <span className="coderow__kind">{c.unitsPerPack > 1 ? `Pack de ${c.unitsPerPack}` : 'Pot unitaire'}</span>
                  <span className="coderow__code">{formatBarcode(c.code)}</span>
                  <div className="coderow__units">
                    <Stepper
                      value={units}
                      onChange={(v) => setDraft({ ...draft, units: { ...draft.units, [c.code]: v } })}
                      min={1}
                      max={12}
                      prefix="×"
                      modified={dirtyCodes.has(c.code)}
                      label={`Pots avec le code ${formatBarcode(c.code)}`}
                    />
                  </div>
                  <div className="coderow__actions">
                    <Button variant="link" size="sm" onClick={() => setCodeSheet({ kind: 'edit', code: c.code, units: c.unitsPerPack })}>
                      Modifier
                    </Button>
                    <Button
                      variant="link"
                      size="sm"
                      onClick={() => setCodeSheet({ kind: 'edit', code: c.code, units: c.unitsPerPack, rescan: true })}
                    >
                      Rescanner
                    </Button>
                    <Button variant="link" size="sm" className="coderow__remove" onClick={() => setRemoveCode(c.code)}>
                      Retirer
                    </Button>
                  </div>
                </div>
              )
            })}
            <button type="button" className="codes__add" onClick={() => setCodeSheet({ kind: 'add' })}>
              <span className="codes__plus" aria-hidden="true">
                +
              </span>
              Ajouter un code-barres <span className="codes__ex">(ex. celui du pack)</span>
            </button>
          </section>

          {/* Base partagée : proposer une correction */}
          <section className="pcard">
            <h2 className="pcard__title">Base partagée</h2>
            <p className="pcard__help">
              Open Food Facts se trompait sur ce pot ? Propose ta correction : une fois relue, elle aidera les autres
              parents qui utilisent Repas Bébé.
            </p>
            <a
              className={buttonClass('secondary', 'sm', false, 'pcard__cta')}
              href={correctionIssueUrl({ codes: detail.codes.map((c) => ({ code: c.code, units: c.unitsPerPack })), name: p.name, brand: p.brand, unitSize: p.unitSize })}
              target="_blank"
              rel="noreferrer"
            >
              Proposer une correction
            </a>
          </section>

          {/* Zone de danger */}
          <section className="danger">
            <Button variant="danger" block onClick={() => setConfirmDelete(true)}>
              Supprimer le produit
            </Button>
            <span className="danger__note">Supprime aussi ses codes-barres.</span>
          </section>
        </div>
      </div>

      {/* ---------- Feuilles ---------- */}
      <PhotoZoom
        open={photo}
        src={p.imageUrl}
        title={p.name}
        meta={[p.brand, p.unitSize, `${p.stock} en stock`].filter(Boolean).join(' · ')}
        onClose={() => setPhoto(false)}
      />

      <CodeSheet
        mode={codeSheet}
        productId={p.id}
        productName={p.name}
        onClose={() => setCodeSheet(null)}
        onDone={(msg) => {
          setCodeSheet(null)
          void refresh()
          toast({ kind: 'succes', message: `✓ ${msg}` })
        }}
        onMergeRequest={(other) => openMerge(other)}
      />

      {/* F6 : retirer un code (le dernier : avertissement) */}
      <ConfirmSheet
        open={removeCode !== null}
        title={detail.codes.length <= 1 ? 'Retirer le dernier code-barres ?' : 'Retirer ce code-barres ?'}
        cancelLabel="Garder"
        confirmLabel="Retirer le code"
        confirmVariant="danger-solid"
        loading={busy}
        onClose={() => setRemoveCode(null)}
        onConfirm={async () => {
          const code = removeCode!
          const ok = await immediate(
            () => removeBarcode({ data: { productId: p.id, code } }),
            'Code-barres retiré',
            "Le code n'a pas pu être retiré",
          )
          if (ok) setRemoveCode(null)
        }}
      >
        <p className="sheet__text">
          {detail.codes.length <= 1
            ? `Sans code-barres, « ${p.name} » ne pourra plus être scanné. Son stock et sa place dans le menu restent.`
            : `Le code ${removeCode ? formatBarcode(removeCode) : ''} ne sera plus reconnu au scan. Le stock ne change pas.`}
        </p>
      </ConfirmSheet>

      {/* F7 : supprimer le produit */}
      <ConfirmSheet
        open={confirmDelete}
        title={`Supprimer « ${p.name} » ?`}
        confirmLabel="Supprimer"
        confirmVariant="danger-solid"
        loading={busy}
        onClose={() => setConfirmDelete(false)}
        onConfirm={async () => {
          setBusy(true)
          try {
            await deleteProduct({ data: { productId: p.id } })
            setConfirmDelete(false)
            leavingRef.current = true // produit supprimé : plus de brouillon à protéger
            toast({ kind: 'neutre', message: `« ${p.name} » supprimé` })
            await navigate({ to: '/stock' })
          } catch (e) {
            toast({ kind: 'erreur', message: isNetworkError(e) ? 'Pas de connexion' : "Le produit n'a pas pu être supprimé" })
          } finally {
            setBusy(false)
          }
        }}
      >
        <p className="sheet__text">
          {deleteConsequences(detail.codes.length, p.stock, menuLabels)} C’est définitif.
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
            'Produits fusionnés',
            "La fusion n'a pas pu être faite",
          )
          if (ok) setMerge(null)
        }}
      />

      {/* F8 : quitter avec des changements */}
      <ConfirmSheet
        open={blocker.status === 'blocked'}
        title="Enregistrer avant de partir ?"
        cancelLabel="Quitter sans enregistrer"
        confirmLabel="Enregistrer"
        loading={saving}
        onClose={() => blocker.reset?.()}
        onCancel={() => blocker.proceed?.()}
        onConfirm={async () => {
          if (await save()) blocker.proceed?.()
          else blocker.reset?.()
        }}
      >
        <p className="sheet__text">
          Tu as changé {changedWords} de ce pot. Si tu quittes maintenant, ces changements seront perdus.
        </p>
      </ConfirmSheet>
    </div>
  )
}

function deleteConsequences(codes: number, stock: number, menu: string[]): string {
  const parts = [
    codes === 0 ? null : `Ses ${codes > 1 ? `${codes} codes-barres` : 'code-barres'}`,
    `${codes === 0 ? 'Ses' : 'et ses'} ${stock} pot${stock > 1 ? 's' : ''} en stock seront effacés.`,
  ].filter(Boolean)
  const first = parts.join(' ')
  const menuText = menu.length
    ? ` ${menu.length > 1 ? 'Les cases' : 'La case'} ${joinFr(menu)} du menu ${menu.length > 1 ? 'seront vidées' : 'sera vidée'}.`
    : ''
  return first + menuText
}
