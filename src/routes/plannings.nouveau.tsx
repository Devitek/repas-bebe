import { createFileRoute, useNavigate, useRouter } from '@tanstack/react-router'
import { useState } from 'react'
import { Trans, useLingui } from '@lingui/react/macro'
import { Button, TextField, useToast } from '../components/ui'
import { BackLink } from '../components/Nav'
import { DefaultSwitch, HomeMealsCard } from '../components/planning/PlanningGrid'
import { savePlanning } from '../server/plannings'
import { ALL_HOME_MASK } from '../lib/planning'
import { refreshProfile } from '../lib/profile'
import { useProfile } from '../lib/useProfile'
import { errorText } from '../lib/errors'

// Nouveau planning de l'enfant courant (24c) : nom vide, grille cochée à 14/14
// (arbitrage), « Utiliser par défaut » désactivé.
export const Route = createFileRoute('/plannings/nouveau')({ component: NewPlanningPage })

function NewPlanningPage() {
  const { t, i18n } = useLingui()
  const router = useRouter()
  const navigate = useNavigate()
  const toast = useToast()
  const { current } = useProfile()
  const childName = current?.name ?? ''

  const [name, setName] = useState('')
  const [homeMask, setHomeMask] = useState(ALL_HOME_MASK)
  const [isDefault, setIsDefault] = useState(false)
  const [saving, setSaving] = useState(false)

  const trimmed = name.trim()
  const back = () => void navigate({ to: '/plannings' })

  const create = async () => {
    if (!trimmed) return
    setSaving(true)
    try {
      await savePlanning({ data: { name: trimmed, homeMask, isDefault } })
      await navigate({ to: '/plannings', replace: true })
      await refreshProfile(router)
      toast({ kind: 'succes', message: t`✓ Planning « ${trimmed} » créé` })
    } catch (e) {
      toast({ kind: 'erreur', message: errorText(i18n, e) })
      setSaving(false)
    }
  }

  return (
    <div className="plan plan--new">
      <div className="plan__top">
        <BackLink label={t`Plannings de ${childName}`} onClick={back} />
      </div>
      <h1 className="plan__title">
        <Trans>Nouveau planning</Trans>
      </h1>

      <form
        className="plan__form"
        onSubmit={(e) => {
          e.preventDefault()
          void create()
        }}
      >
        <TextField
          label={<Trans>Nom du planning</Trans>}
          value={name}
          placeholder={t`Ex. Semaine crèche`}
          maxLength={40}
          autoComplete="off"
          highlight={!trimmed}
          onChange={(e) => setName(e.target.value)}
        />

        <HomeMealsCard mask={homeMask} onChange={setHomeMask} />

        <DefaultSwitch childName={childName} checked={isDefault} locked={false} onChange={setIsDefault} />

        <div className="plan__cta">
          <Button variant="secondary" className="plan__cancel" onClick={back} disabled={saving}>
            <Trans>Annuler</Trans>
          </Button>
          <Button
            type="submit"
            size="xl"
            className="plan__create"
            disabled={!trimmed}
            sub={trimmed ? undefined : t`il manque le nom`}
            loading={saving}
            loadingLabel={t`Création…`}
          >
            <Trans>Créer le planning</Trans>
          </Button>
        </div>
      </form>
    </div>
  )
}
