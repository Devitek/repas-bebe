import { createFileRoute, useNavigate, useRouter } from '@tanstack/react-router'
import { useState } from 'react'
import { Trans, useLingui } from '@lingui/react/macro'
import { Button } from '../components/ui'
import { MireAddTile, MireTile } from '../components/profile/MireTile'
import { ProfileIcon } from '../components/profile/icons'
import { chooseChild } from '../lib/profile'
import { useProfile } from '../lib/useProfile'

// Mire de sélection de l'enfant (20a-d) et mode gestion (?gerer=1).
export const Route = createFileRoute('/enfants/')({
  validateSearch: (s: Record<string, unknown>): { redirect?: string; gerer?: boolean } => ({
    ...(typeof s.redirect === 'string' && s.redirect.startsWith('/') ? { redirect: s.redirect } : {}),
    ...(s.gerer === true || s.gerer === 'true' || s.gerer === 1 ? { gerer: true } : {}),
  }),
  component: MirePage,
})

function MirePage() {
  const { redirect, gerer } = Route.useSearch()
  const manage = !!gerer
  const { t } = useLingui()
  const router = useRouter()
  const navigate = useNavigate()
  const { children } = useProfile()
  const [busy, setBusy] = useState<number | null>(null)

  const pick = async (id: number) => {
    if (manage) {
      await navigate({ to: '/enfants/$id', params: { id: String(id) } })
      return
    }
    if (busy !== null) return
    setBusy(id)
    try {
      await chooseChild(router, id)
      await navigate({ href: redirect ?? '/' })
    } finally {
      setBusy(null)
    }
  }

  const setManage = (on: boolean) =>
    void navigate({ to: '/enfants', search: (prev) => ({ redirect: prev.redirect, ...(on ? { gerer: true } : {}) }), replace: true })

  return (
    <div className={`mire${manage ? ' mire--manage' : ''}`}>
      {/* Nom de l'application : non traduit (comme la barre du haut) */}
      <div className="mire__logo">Repas Bébé</div>
      <h1 className="mire__title">{manage ? <Trans>Gérer les profils</Trans> : <Trans>Qui mange ?</Trans>}</h1>
      <p className="mire__sub">
        {manage ? <Trans>Touche un profil pour le modifier.</Trans> : <Trans>Choisis l'enfant pour voir son menu.</Trans>}
      </p>

      <div className="mire__tiles" aria-busy={busy !== null || undefined}>
        {children.map((c) => (
          <MireTile key={c.id} child={c} manage={manage} onPick={() => void pick(c.id)} />
        ))}
        <MireAddTile />
      </div>

      <div className="mire__foot">
        {manage ? (
          <Button size="xl" className="mire__done" onClick={() => setManage(false)}>
            <Trans>Terminé</Trans>
          </Button>
        ) : (
          <Button variant="link" className="mire__manage" icon={<ProfileIcon name="pencil" size={18} />} onClick={() => setManage(true)}>
            {t`Gérer les profils`}
          </Button>
        )}
      </div>
    </div>
  )
}
