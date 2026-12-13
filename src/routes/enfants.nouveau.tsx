import { createFileRoute, useCanGoBack, useNavigate, useRouter } from '@tanstack/react-router'
import { useEffect, useRef, useState } from 'react'
import { Trans, useLingui } from '@lingui/react/macro'
import { Button, useToast } from '../components/ui'
import { BackLink } from '../components/Nav'
import { ProfileForm } from '../components/profile/ProfileForm'
import { firstFreeAvatar, isFutureDate, randomFreeAvatar } from '../components/profile/draft'
import type { ProfileDraft } from '../components/profile/draft'
import { createChild } from '../server/children'
import { writeChildLocal } from '../lib/child'
import { chooseChild } from '../lib/profile'
import { useProfile } from '../lib/useProfile'
import { isoLocal } from '../lib/dates'
import { errorText } from '../lib/errors'

// Créer un profil (21a, 21c).
export const Route = createFileRoute('/enfants/nouveau')({ component: NewChildPage })

function NewChildPage() {
  const { t, i18n } = useLingui()
  const router = useRouter()
  const navigate = useNavigate()
  const canGoBack = useCanGoBack()
  const toast = useToast()
  const { children } = useProfile()
  const taken = children.map((c) => c.avatar)

  const [draft, setDraft] = useState<ProfileDraft>(() => ({
    name: '',
    avatar: firstFreeAvatar(taken),
    photo: null,
    birthDate: '',
  }))
  const [today, setToday] = useState('')
  const [nameTouched, setNameTouched] = useState(false)
  const [saving, setSaving] = useState(false)
  const avatarTouched = useRef(false)

  // Côté navigateur seulement (pas d'écart d'hydratation) : date du jour et
  // avatar tiré au sort parmi ceux pas encore pris.
  useEffect(() => {
    setToday(isoLocal(new Date()))
    if (!avatarTouched.current) setDraft((d) => ({ ...d, avatar: randomFreeAvatar(taken) }))
  }, []) // une seule fois, au montage

  const name = draft.name.trim()
  const future = isFutureDate(draft.birthDate, today)
  const canCreate = !!name && !future

  const back = () => {
    if (canGoBack) router.history.back()
    else void navigate({ to: '/enfants' })
  }

  const create = async () => {
    if (!canCreate) {
      setNameTouched(true)
      return
    }
    setSaving(true)
    try {
      const child = await createChild({ data: { name, avatar: draft.avatar } })
      // Photo et date de naissance : seulement sur ce téléphone, une fois l'id connu
      if (draft.photo || draft.birthDate) {
        try {
          writeChildLocal(child.id, { photo: draft.photo ?? undefined, birthDate: draft.birthDate || undefined })
        } catch {
          toast({ kind: 'erreur', message: t`La photo n'a pas pu être gardée sur ce téléphone.` })
        }
      }
      await chooseChild(router, child.id)
      const childName = child.name
      toast({ kind: 'succes', message: t`✓ Profil de ${childName} créé` })
      await navigate({ to: '/' })
    } catch (e) {
      toast({ kind: 'erreur', message: errorText(i18n, e) })
      setSaving(false)
    }
  }

  const sub = !name ? t`il manque le prénom` : future ? t`la date est dans le futur` : undefined
  const label = name ? t`Créer le profil de ${name}` : t`Créer le profil`

  return (
    <div className="profile profile--new">
      <div className="profile__top">
        <BackLink label={t`Annuler`} onClick={back} />
      </div>
      <h1 className="profile__title">
        <Trans>Nouvel enfant</Trans>
      </h1>

      <ProfileForm
        mode="new"
        childId={0}
        draft={draft}
        today={today}
        showNameError={nameTouched}
        onNameBlur={() => setNameTouched(true)}
        onChange={(patch) => {
          if (patch.avatar) avatarTouched.current = true
          setDraft((d) => ({ ...d, ...patch }))
        }}
      >
        <div className="profile__cta">
          <Button variant="secondary" className="profile__cancel" onClick={back} disabled={saving}>
            <Trans>Annuler</Trans>
          </Button>
          <Button
            size="xl"
            className="profile__create"
            disabled={!canCreate}
            sub={canCreate ? undefined : sub}
            loading={saving}
            loadingLabel={t`Création…`}
            onClick={() => void create()}
          >
            {label}
          </Button>
        </div>
      </ProfileForm>
    </div>
  )
}
