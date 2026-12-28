import { createFileRoute, Link, useBlocker, useNavigate, useRouter } from '@tanstack/react-router'
import { useEffect, useRef, useState } from 'react'
import type { MessageDescriptor } from '@lingui/core'
import { msg, plural } from '@lingui/core/macro'
import { Plural, Trans, useLingui } from '@lingui/react/macro'
import { Button, useToast } from '../components/ui'
import { BackLink } from '../components/Nav'
import { ConfirmSheet } from '../components/ConfirmSheet'
import { ProfileForm } from '../components/profile/ProfileForm'
import type { ProfileModified } from '../components/profile/ProfileForm'
import { DeleteChildSheet } from '../components/profile/DeleteChildSheet'
import { ProfileIcon } from '../components/profile/icons'
import { isFutureDate } from '../components/profile/draft'
import type { ProfileDraft } from '../components/profile/draft'
import { deleteChild, updateChild } from '../server/children'
import { listPlannings } from '../server/plannings'
import { useChildrenLocal, writeChildLocal } from '../lib/child'
import { forgetChild, refreshProfile } from '../lib/profile'
import { useProfile } from '../lib/useProfile'
import { isoLocal, joinList } from '../lib/dates'
import { errorText } from '../lib/errors'

// Modifier un profil (21b, 21c, 21d), en brouillon comme la fiche produit :
// la barre Annuler / Enregistrer n'apparaît qu'après une modification.
export const Route = createFileRoute('/enfants/$id')({
  // Plannings de l'enfant courant (le serveur ne travaille que sur lui) ;
  // sans enfant choisi, pas de ligne « Plannings ».
  loader: async () => ({ plannings: await listPlannings().catch(() => null) }),
  component: EditChildPage,
})

const FIELD_WORDS: Record<keyof ProfileDraft, MessageDescriptor> = {
  name: msg`le prénom`,
  avatar: msg`l'avatar`,
  photo: msg`la photo`,
  birthDate: msg`la date de naissance`,
}
const FIELDS = ['name', 'avatar', 'photo', 'birthDate'] as const

function EditChildPage() {
  const { id } = Route.useParams()
  const childId = Number(id)
  const { children, current } = useProfile()
  const { plannings } = Route.useLoaderData()
  const child = children.find((c) => c.id === childId)
  if (!child) return <ChildNotFound />
  return (
    <EditChild
      key={child.id}
      child={child}
      onlyChild={children.length <= 1}
      plannings={child.id === current?.id ? plannings : null}
    />
  )
}

function ChildNotFound() {
  const navigate = useNavigate()
  const { t } = useLingui()
  return (
    <div className="profile">
      <div className="profile__top">
        <BackLink label={t`Réglages`} onClick={() => void navigate({ to: '/reglages' })} />
      </div>
      <h1 className="profile__title">
        <Trans>Profil introuvable</Trans>
      </h1>
      <p className="page__subtitle">
        <Trans>Il a peut-être été supprimé sur un autre appareil.</Trans>
      </p>
    </div>
  )
}

function EditChild({
  child,
  onlyChild,
  plannings,
}: {
  child: { id: number; name: string; avatar: ProfileDraft['avatar'] }
  onlyChild: boolean
  /** Plannings, seulement si ce profil est celui de l'enfant courant. */
  plannings: { name: string; isDefault: boolean }[] | null
}) {
  const { t, i18n } = useLingui()
  const router = useRouter()
  const navigate = useNavigate()
  const toast = useToast()
  const { current } = useProfile()
  const local = useChildrenLocal()[child.id]

  // Valeurs enregistrées (serveur + téléphone) et modifications en cours
  const original: ProfileDraft = {
    name: child.name,
    avatar: child.avatar,
    photo: local?.photo ?? null,
    birthDate: local?.birthDate ?? '',
  }
  const [edits, setEdits] = useState<Partial<ProfileDraft>>({})
  const draft: ProfileDraft = { ...original, ...edits }
  const [today, setToday] = useState('')
  const [saving, setSaving] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)
  useEffect(() => setToday(isoLocal(new Date())), [])

  const dirty: ProfileModified = {
    name: draft.name.trim() !== original.name,
    avatar: draft.avatar !== original.avatar,
    photo: draft.photo !== original.photo,
    birthDate: draft.birthDate !== original.birthDate,
  }
  const changeCount = FIELDS.filter((k) => dirty[k]).length
  const isDirty = changeCount > 0
  const name = draft.name.trim()
  const future = isFutureDate(draft.birthDate, today)
  const canSave = !!name && !future

  // Garde de sortie (navigation interne + fermeture de l'onglet)
  const dirtyRef = useRef(isDirty)
  dirtyRef.current = isDirty
  const leavingRef = useRef(false)
  const blocker = useBlocker({
    shouldBlockFn: ({ next }) => !leavingRef.current && dirtyRef.current && next.pathname !== `/enfants/${child.id}`,
    enableBeforeUnload: () => !leavingRef.current && dirtyRef.current,
    withResolver: true,
  })

  const save = async () => {
    if (!canSave) return false
    setSaving(true)
    try {
      if (dirty.name || dirty.avatar) {
        await updateChild({ data: { id: child.id, name, avatar: draft.avatar } })
      }
      if (dirty.photo || dirty.birthDate) {
        // Sur ce téléphone seulement, jamais envoyées
        writeChildLocal(child.id, { photo: draft.photo ?? undefined, birthDate: draft.birthDate || undefined })
      }
      setEdits({})
      await refreshProfile(router)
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
      const now = new Date()
      const minutes = now.getHours() * 60 + now.getMinutes()
      const { returned } = await deleteChild({
        data: {
          id: child.id,
          today: isoLocal(now),
          served: { midi: minutes >= 13 * 60, soir: minutes >= 19 * 60 + 30 },
        },
      })
      writeChildLocal(child.id, null)
      leavingRef.current = true // profil supprimé : plus de brouillon à protéger
      setConfirmDelete(false)
      // On quitte la page avant de recharger les profils (sinon « Profil introuvable » s'afficherait)
      await navigate({ to: '/reglages' })
      if (child.id === current?.id) await forgetChild(router)
      else await refreshProfile(router)
      const deletedName = child.name
      toast({
        kind: 'neutre',
        message:
          returned > 0
            ? i18n._(
                msg({
                  message: plural(returned, {
                    one: `Profil de ${deletedName} supprimé · # pot revient dans le placard`,
                    other: `Profil de ${deletedName} supprimé · # pots reviennent dans le placard`,
                  }),
                }),
              )
            : t`Profil de ${deletedName} supprimé`,
      })
    } catch (e) {
      toast({ kind: 'erreur', message: errorText(i18n, e) })
    } finally {
      setDeleting(false)
    }
  }

  const goBack = () => void navigate({ to: '/reglages' })
  const titleName = original.name
  const saveLabel = !name
    ? t`il manque le prénom`
    : future
      ? t`la date est dans le futur`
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

  return (
    <div className={`profile${isDirty ? ' is-dirty' : ''}`}>
      {/* Barre d'enregistrement (mobile : en bas ; ordinateur : en haut) */}
      <div className={`savebar${isDirty ? ' is-visible' : ''}`} role="region" aria-label={t`Changements non enregistrés`}>
        <BackLink label={t`Réglages`} onClick={goBack} />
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

      <div className="profile__top">
        <BackLink label={t`Réglages`} onClick={goBack} />
      </div>
      <h1 className="profile__title">
        <Trans>Profil de {titleName}</Trans>
      </h1>

      <ProfileForm
        mode="edit"
        childId={child.id}
        draft={draft}
        today={today}
        showNameError
        modified={dirty}
        onChange={(patch) => setEdits((e) => ({ ...e, ...patch }))}
      >
        <div className="local-box">
          <ProfileIcon name="phone" size={18} />
          <p>
            <Trans>
              <b>La photo et la date de naissance restent sur ce téléphone.</b> Elles ne sont jamais envoyées. Sur tes
              autres appareils, {titleName} apparaît avec son avatar.
            </Trans>
          </p>
        </div>

        {plannings && plannings.length > 0 && (
          <PlanningsLink childName={titleName} plannings={plannings} />
        )}

        {onlyChild ? (
          <p className="profile__only">
            <Trans>C'est le seul profil : pour le supprimer, ajoute d'abord un autre enfant.</Trans>
          </p>
        ) : (
          <section className="danger profile__danger">
            <Button variant="danger" block icon={<ProfileIcon name="trash" size={18} />} onClick={() => setConfirmDelete(true)}>
              <Trans>Supprimer le profil de {titleName}</Trans>
            </Button>
            <span className="danger__note">
              <Trans>Supprime ses menus, ses notes et ses plannings. Le stock reste.</Trans>
            </span>
          </section>
        )}
      </ProfileForm>

      <DeleteChildSheet
        open={confirmDelete}
        name={titleName}
        loading={deleting}
        onConfirm={() => void remove()}
        onClose={() => setConfirmDelete(false)}
      />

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
          <Trans>Tu as changé {changedWords} de ce profil. Si tu quittes maintenant, ces changements seront perdus.</Trans>
        </p>
      </ConfirmSheet>
    </div>
  )
}

// Ligne « Plannings de Lou · « Semaine nounou » par défaut · 2 plannings » (21b).
function PlanningsLink({ childName, plannings }: { childName: string; plannings: { name: string; isDefault: boolean }[] }) {
  const defaultName = (plannings.find((p) => p.isDefault) ?? plannings[0]).name
  const count = plannings.length
  return (
    <div className="set-list">
      <Link to="/plannings" className="lrow">
        <span className="lrow__box">
          <ProfileIcon name="calendar" size={20} />
        </span>
        <span className="lrow__text">
          <span className="lrow__title">
            <Trans>Plannings de {childName}</Trans>
          </span>
          <span className="lrow__sub">
            <Plural
              value={count}
              one={`« ${defaultName} » par défaut · # planning`}
              other={`« ${defaultName} » par défaut · # plannings`}
            />
          </span>
        </span>
        <span className="lrow__chev" aria-hidden="true">
          <svg className="pico" viewBox="0 0 24 24" width={20} height={20} focusable="false">
            <path d="M10 7l5 5-5 5" />
          </svg>
        </span>
      </Link>
    </div>
  )
}
