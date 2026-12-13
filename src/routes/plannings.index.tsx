import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { Trans, useLingui } from '@lingui/react/macro'
import { BackLink } from '../components/Nav'
import { buttonClass } from '../components/ui/Button'
import { ChildAvatar } from '../components/ChildAvatar'
import { HomeCount, MiniGrid } from '../components/planning/MiniGrid'
import { PlanIcon } from '../components/planning/PlanningGrid'
import { listPlannings } from '../server/plannings'
import { useProfile } from '../lib/useProfile'

// Plannings de l'enfant courant (24a) : page de détail « ‹ Réglages ».
export const Route = createFileRoute('/plannings/')({
  loader: async () => ({ plannings: await listPlannings() }),
  component: PlanningsPage,
})

function PlanningsPage() {
  const { t } = useLingui()
  const navigate = useNavigate()
  const { plannings } = Route.useLoaderData()
  const { current } = useProfile()
  const childName = current?.name ?? ''

  return (
    <div className="plans">
      <div className="plan__top">
        <BackLink label={t`Réglages`} onClick={() => void navigate({ to: '/reglages' })} />
      </div>
      <div className="plans__head">
        {current && <ChildAvatar child={current} size={36} />}
        <h1 className="plan__title">
          <Trans>Plannings de {childName}</Trans>
        </h1>
      </div>
      <p className="plans__intro">
        <Trans>
          Un planning dit quels repas {childName} prend à la maison. Le menu ne prévoit un pot que pour ceux-là. Choisis le
          planning de chaque semaine dans le menu.
        </Trans>
      </p>

      <ul className="plans__list">
        {plannings.map((p) => (
          <li key={p.id}>
            <Link to="/plannings/$id" params={{ id: String(p.id) }} className="plan-card">
              <MiniGrid mask={p.homeMask} />
              <span className="plan-card__text">
                <span className="plan-card__name">
                  {p.name}
                  {p.isDefault && (
                    <span className="badge badge--defaut">
                      <Trans>Par défaut</Trans>
                    </span>
                  )}
                </span>
                <span className="plan-card__sub">
                  <HomeCount mask={p.homeMask} />
                </span>
              </span>
              <span className="plan-card__chev">
                <PlanIcon name="right" size={20} />
              </span>
            </Link>
          </li>
        ))}
      </ul>

      <Link to="/plannings/nouveau" className={buttonClass('secondary', 'md', true, 'plans__new')}>
        <PlanIcon name="plus" size={20} />
        <Trans>Nouveau planning</Trans>
      </Link>
    </div>
  )
}
