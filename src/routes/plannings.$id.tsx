import { createFileRoute, useBlocker, useNavigate, useRouter } from '@tanstack/react-router'
import { useRef, useState } from 'react'
import type { MessageDescriptor } from '@lingui/core'
import { msg, plural } from '@lingui/core/macro'
import { Trans, useLingui } from '@lingui/react/macro'
import { Button, TextField, useToast } from '../components/ui'
import { BackLink } from '../components/Nav'
import { ConfirmSheet } from '../components/ConfirmSheet'
import { DefaultSwitch, HomeMealsCard, PlanIcon } from '../components/planning/PlanningGrid'
import { deletePlanning, getPlanning, savePlanning } from '../server/plannings'
import { refreshProfile } from '../lib/profile'
import { useProfile } from '../lib/useProfile'
import { joinList } from '../lib/dates'
import { errorText } from '../lib/errors'

// Modifier un planning de l'enfant courant (24b), en brouillon comme la fiche
// produit : la barre Annuler / Enregistrer n'apparaît qu'après une modification.
export const Route = createFileRoute('/plannings/$id')({
  loader: async ({ params }) => {
    const id = Number(params.id)
    return { planning: Number.isInteger(id) ? await getPlanning({ data: { id } }) : null }
  },
  component: EditPlanningPage,
})

type Draft = { name: string; homeMask: number; isDefault: boolean }
const FIELDS = ['name', 'homeMask', 'isDefault'] as const
const FIELD_WORDS: Record<keyof Draft, MessageDescriptor> = {
  name: msg`le nom`,
  homeMask: msg`les repas à la maison`,
  isDefault: msg`le planning par défaut`,
}

function EditPlanningPage() {
  const { planning } = Route.useLoaderData()
  if (!planning) return <PlanningNotFound />
  return <EditPlanning key={planning.id} planning={planning} />
}

function PlanningNotFound() {
  const { t } = useLingui()
  const navigate = useNavigate()
  const { current } = useProfile()
  const childName = current?.name ?? ''
  return (
    <div className="plan">
      <div className="plan__top">
        <BackLink label={t`Plannings de ${childName}`} onClick={() => void navigate({ to: '/plannings' })} />
      </div>
      <h1 className="plan__title">
        <Trans>Planning introuvable</Trans>
      </h1>
      <p className="plans__intro">
        <Trans>Il a peut-être été supprimé sur un autre appareil.</Trans>
      </p>
    </div>
  )
}

function EditPlanning({ planning }: { planning: Draft & { id: number } }) {
  const { t, i18n } = useLingui()
  const router = useRouter()
  const navigate = useNavigate()
  const toast = useToast()
  const { current } = useProfile()
  const childName = current?.name ?? ''

  const original: Draft = { name: planning.name, homeMask: planning.homeMask, isDefault: planning.isDefault }
  const [edits, setEdits] = useState<Partial<Draft>>({})
  const draft: Draft = { ...original, ...edits }
  const [saving, setSaving] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const name = draft.name.trim()
  const dirty: Record<keyof Draft, boolean> = {
    name: name !== original.name,
    homeMask: draft.homeMask !== original.homeMask,
    isDefault: draft.isDefault !== original.isDefault,
  }
  const changeCount = FIELDS.filter((k) => dirty[k]).length
  const isDirty = changeCount > 0
  const canSave = !!name

  // Garde de sortie (navigation interne + fermeture de l'onglet)
  const dirtyRef = useRef(isDirty)
  dirtyRef.current = isDirty
  const leavingRef = useRef(false)
  const blocker = useBlocker({
    shouldBlockFn: ({ next }) => !leavingRef.current && dirtyRef.current && next.pathname !== `/plannings/${planning.id}`,
    enableBeforeUnload: () => !leavingRef.current && dirtyRef.current,
    withResolver: true,
  })

  const save = async () => {
    if (!canSave) return false
    setSaving(true)
    try {
      await savePlanning({ data: { id: planning.id, name, homeMask: draft.homeMask, isDefault: draft.isDefault } })
      // Recharge la page (et l'état des profils, qui peut citer le planning par défaut)
      await refreshProfile(router)
      setEdits({})
      toast({ kind: 'succes', message: t`✓ Enregistré` })
      return true
    } catch (e) {
      toast({ kind: 'erreur', message: errorText(i18n, e), action: { label: t`Réessayer`, onClick: () => void save() } })
      return false
    } finally {
      setSaving(false)
    }
  }

  const remove = async () => {
    setDeleting(true)
    try {
      await deletePlanning({ data: { id: planning.id } })
      leavingRef.current = true // planning supprimé : plus de brouillon à protéger
      setConfirmDelete(false)
      await navigate({ to: '/plannings', replace: true })
      await refreshProfile(router)
      const deletedName = planning.name
      toast({ kind: 'neutre', message: t`Planning « ${deletedName} » supprimé` })
    } catch (e) {
      toast({ kind: 'erreur', message: errorText(i18n, e) })
    } finally {
      setDeleting(false)
    }
  }

  const goBack = () => void navigate({ to: '/plannings' })
  const backLabel = t`Plannings de ${childName}`
  const saveLabel = !name
    ? t`il manque le nom`
    : i18n._(
        msg({
          message: plural(changeCount, {
            one: '# modification non enregistrée',
            other: '# modifications non enregistrées',
          }),
        }),
      )
  const changedWords = joinList(
    i18n,
    FIELDS.filter((k) => dirty[k]).map((k) => i18n._(FIELD_WORDS[k])),
  )
  const titleName = original.name

  return (
    <div className={`plan${isDirty ? ' is-dirty' : ''}`}>
      {/* Barre d'enregistrement (mobile : en bas ; ordinateur : en haut) */}
      <div className={`savebar${isDirty ? ' is-visible' : ''}`} role="region" aria-label={t`Changements non enregistrés`}>
        <BackLink label={backLabel} onClick={goBack} />
        <span className="savebar__label" aria-live="polite">
          {saveLabel}
        </span>
        <div className="savebar__actions">
          <Button variant="secondary" className="savebar__cancel" onClick={() => setEdits({})} disabled={saving}>
            <Trans>Annuler</Trans>
          </Button>
          <Button className="savebar__save" onClick={() => void save()} disabled={!canSave} loading={saving} loadingLabel={t`Enregistrement…`}>
            <Trans>Enregistrer</Trans>
          </Button>
        </div>
      </div>

      <div className="plan__top">
        <BackLink label={backLabel} onClick={goBack} />
      </div>
      <h1 className="plan__title">
        <Trans>Modifier le planning</Trans>
      </h1>

      <div className="plan__form">
        <TextField
          label={<Trans>Nom du planning</Trans>}
          value={draft.name}
          placeholder={t`Ex. Semaine crèche`}
          maxLength={40}
          autoComplete="off"
          modified={dirty.name}
          error={name ? undefined : t`Donne un nom au planning.`}
          onChange={(e) => setEdits((d) => ({ ...d, name: e.target.value }))}
        />

        <HomeMealsCard
          mask={draft.homeMask}
          modified={dirty.homeMask}
          onChange={(homeMask) => setEdits((d) => ({ ...d, homeMask }))}
        />

        <DefaultSwitch
          childName={childName}
          checked={draft.isDefault}
          locked={original.isDefault}
          modified={dirty.isDefault}
          onChange={(isDefault) => setEdits((d) => ({ ...d, isDefault }))}
        />

        {original.isDefault ? (
          <p className="plan__note">
            <Trans>Le planning par défaut ne peut pas être supprimé.</Trans>
          </p>
        ) : (
          <section className="danger plan__danger">
            <Button variant="danger" block icon={<PlanIcon name="trash" size={18} />} onClick={() => setConfirmDelete(true)}>
              <Trans>Supprimer le planning</Trans>
            </Button>
            <span className="danger__note">
              <Trans>Les semaines qui le suivaient gardent leurs repas.</Trans>
            </span>
          </section>
        )}
      </div>

      <ConfirmSheet
        open={confirmDelete}
        title={t`Supprimer le planning « ${titleName} » ?`}
        confirmLabel={t`Supprimer`}
        confirmVariant="danger-solid"
        loading={deleting}
        onConfirm={() => void remove()}
        onClose={() => setConfirmDelete(false)}
      >
        <p className="sheet__text">
          <Trans>
            Il disparaît sur tous les appareils. Les semaines qui le suivaient gardent leurs repas à la maison.
          </Trans>
        </p>
      </ConfirmSheet>

      {/* Quitter avec des changements */}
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
          <Trans>Tu as changé {changedWords} de ce planning. Si tu quittes maintenant, ces changements seront perdus.</Trans>
        </p>
      </ConfirmSheet>
    </div>
  )
}
