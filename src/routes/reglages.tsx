import { createFileRoute, Link, useNavigate, useRouter } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { Plural, Trans, useLingui } from '@lingui/react/macro'
import { version } from '../../package.json'
import { BackLink } from '../components/Nav'
import { Button, useToast } from '../components/ui'
import { ChildAvatar } from '../components/ChildAvatar'
import { Ico, useChildAges } from '../components/profile/ChildSwitcher'
import { ProfileIcon } from '../components/profile/icons'
import { HomeCount, MiniGrid } from '../components/planning/MiniGrid'
import { exportProducts, getSharedSettings, setSharedCorrections } from '../server/shared'
import { listPlannings } from '../server/plannings'
import { useProfile } from '../lib/useProfile'
import { LOCALES, clearLocaleCookie, pickLocale, readLocaleCookie, writeLocaleCookie } from '../lib/i18n'
import type { Locale } from '../lib/i18n'
import { DOCS_URL, REPO_URL } from '../lib/project'
import { isNetworkError } from '../lib/errors'

// Réglages (23a mobile, 23b ordinateur) : page de détail « ‹ Menu ».
// Plannings de l'enfant courant : pas de section sans enfant choisi.
export const Route = createFileRoute('/reglages')({
  loader: async () => {
    const [shared, plannings] = await Promise.all([
      getSharedSettings().catch(() => null),
      // Sans enfant courant (mire pas encore passée), le serveur refuse
      listPlannings().catch(() => null),
    ])
    return { shared, plannings }
  },
  component: SettingsPage,
})

type SectionId = 'enfants' | 'plannings' | 'langue' | 'base' | 'apropos'

function SettingsPage() {
  const { t, i18n } = useLingui()
  const navigate = useNavigate()
  const [active, setActive] = useState<SectionId>('enfants')
  const { current } = useProfile()
  const { plannings } = Route.useLoaderData()
  const showPlannings = !!current && !!plannings

  const sections: { id: SectionId; icon: ReactNode; label: string }[] = [
    { id: 'enfants', icon: <Ico name="users" />, label: t`Enfants` },
    ...(showPlannings
      ? [{ id: 'plannings' as const, icon: <ProfileIcon name="calendar" size={20} />, label: t`Plannings` }]
      : []),
    { id: 'langue', icon: <Ico name="globe" />, label: t`Langue` },
    { id: 'base', icon: <Ico name="share" />, label: t`Base partagée` },
    { id: 'apropos', icon: <Ico name="info" />, label: t`À propos` },
  ]

  // Sommaire (ordinateur) : la section en haut de l'écran est l'entrée active
  useEffect(() => {
    const ids: SectionId[] = showPlannings
      ? ['enfants', 'plannings', 'langue', 'base', 'apropos']
      : ['enfants', 'langue', 'base', 'apropos']
    let frame = 0
    const update = () => {
      frame = 0
      const top = 140
      let current: SectionId = ids[0]
      for (const id of ids) {
        const el = document.getElementById(id)
        if (el && el.getBoundingClientRect().top <= top) current = id
      }
      // Bas de page atteint : la dernière section
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) current = ids[ids.length - 1]
      setActive(current)
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [showPlannings])

  const fr = i18n.locale === 'fr'
  return (
    <div className="settings">
      <div className="settings__top">
        <BackLink label={t`Menu`} onClick={() => void navigate({ to: '/' })} />
      </div>
      <h1 className="settings__title">
        <Trans>Réglages</Trans>
      </h1>
      <div className="settings__layout">
        <nav className="settings__toc" aria-label={t`Sommaire des réglages`}>
          {sections.map((s) => (
            <a
              key={s.id}
              href={`#${s.id}`}
              className={active === s.id ? 'is-on' : undefined}
              aria-current={active === s.id ? 'true' : undefined}
            >
              {s.icon}
              {s.label}
            </a>
          ))}
        </nav>
        <div className="settings__col">
          <ChildrenSection />
          {showPlannings && current && <PlanningsSection childName={current.name} plannings={plannings} />}
          <LanguageSection />
          <SharedSection />
          <Section id="apropos" title={t`À propos`}>
            <div className="set-list">
              <div className="set-row set-row--short">
                <span className="set-row__title">
                  <Trans>Version</Trans>
                </span>
                <span className="set-row__value">{version}</span>
              </div>
              <a className="set-row set-row--short" href={`${DOCS_URL}${fr ? 'fr/' : ''}`} target="_blank" rel="noreferrer">
                <span className="set-row__icon">
                  <Ico name="book" size={22} />
                </span>
                <span className="set-row__title">
                  <Trans>Documentation</Trans>
                </span>
                <span className="set-row__end">
                  <Ico name="ext" />
                </span>
              </a>
              <a className="set-row set-row--short" href={REPO_URL} target="_blank" rel="noreferrer">
                <span className="set-row__icon">
                  <Ico name="code" size={22} />
                </span>
                <span className="set-row__text">
                  <span className="set-row__title">
                    <Trans>Code source</Trans>
                  </span>
                  <span className="set-row__sub">
                    <Trans>Open source, auto-hébergé</Trans>
                  </span>
                </span>
                <span className="set-row__end">
                  <Ico name="ext" />
                </span>
              </a>
            </div>
          </Section>
        </div>
      </div>
    </div>
  )
}

function Section({ id, title, children, help }: { id: SectionId; title: string; children: ReactNode; help?: ReactNode }) {
  return (
    <section id={id} className="settings__section" aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`} className="sect-title">
        {title}
      </h2>
      {children}
      {help && <p className="settings__help">{help}</p>}
    </section>
  )
}

// Enfants : une ligne par enfant (→ son profil), puis « Ajouter un enfant ».
function ChildrenSection() {
  const { t } = useLingui()
  const { children } = useProfile()
  const ageOf = useChildAges()
  return (
    <Section id="enfants" title={t`Enfants`}>
      <div className="set-list">
        {children.map((c) => {
          const age = ageOf(c)
          return (
            <Link key={c.id} to="/enfants/$id" params={{ id: String(c.id) }} className="set-row">
              <ChildAvatar child={c} size={44} />
              <span className="set-row__text">
                <span className="set-row__title">{c.name}</span>
                {age && <span className="set-row__sub">{age}</span>}
              </span>
              <span className="set-row__end">
                <Ico name="right" />
              </span>
            </Link>
          )
        })}
        <Link to="/enfants/nouveau" className="lrow lrow--add">
          <span className="lrow__box lrow__box--add">
            <Ico name="plus" />
          </span>
          <span className="lrow__title">
            <Trans>Ajouter un enfant</Trans>
          </span>
        </Link>
      </div>
    </Section>
  )
}

// Plannings de l'enfant courant (23a, 23b) : aperçu 7 × 2, nom, « Par défaut »,
// nombre de repas à la maison ; puis « Nouveau planning ».
function PlanningsSection({
  childName,
  plannings,
}: {
  childName: string
  plannings: { id: number; name: string; homeMask: number; isDefault: boolean }[]
}) {
  const { t } = useLingui()
  const { children, current } = useProfile()
  const others = children.filter((c) => c.id !== current?.id)
  const otherName = others[0]?.name ?? ''
  return (
    <Section
      id="plannings"
      title={t`Plannings de ${childName}`}
      help={
        others.length === 1 ? (
          <Trans>
            Chaque enfant a ses plannings. Pour {otherName}, change d'enfant en haut du menu. Le planning de la semaine se
            choisit dans le menu.
          </Trans>
        ) : others.length > 1 ? (
          <Trans>
            Chaque enfant a ses plannings. Pour les autres enfants, change d'enfant en haut du menu. Le planning de la
            semaine se choisit dans le menu.
          </Trans>
        ) : (
          <Trans>Chaque enfant a ses plannings. Le planning de la semaine se choisit dans le menu.</Trans>
        )
      }
    >
      <div className="set-list">
        {plannings.map((p) => (
          <Link key={p.id} to="/plannings/$id" params={{ id: String(p.id) }} className="set-row set-row--plan">
            <MiniGrid mask={p.homeMask} />
            <span className="set-row__text">
              <span className="set-row__title plan-name">
                {p.name}
                {p.isDefault && (
                  <span className="badge badge--defaut">
                    <Trans>Par défaut</Trans>
                  </span>
                )}
              </span>
              <span className="set-row__sub">
                <HomeCount mask={p.homeMask} />
              </span>
            </span>
            <span className="set-row__end">
              <Ico name="right" />
            </span>
          </Link>
        ))}
        <Link to="/plannings/nouveau" className="lrow lrow--add">
          <span className="lrow__box lrow__box--add">
            <Ico name="plus" />
          </span>
          <span className="lrow__title">
            <Trans>Nouveau planning</Trans>
          </span>
        </Link>
      </div>
    </Section>
  )
}

// Langue : celle du navigateur (pas de cookie), ou un choix mémorisé (cookie).
function LanguageSection() {
  const { t } = useLingui()
  const router = useRouter()
  // Lus dans le navigateur seulement (cookie, langues du navigateur)
  const [choice, setChoice] = useState<Locale | 'browser' | null>(null)
  const [browserLocale, setBrowserLocale] = useState<Locale | null>(null)
  useEffect(() => {
    setChoice(readLocaleCookie(document.cookie) ?? 'browser')
    setBrowserLocale(pickLocale(null, navigator.languages.join(',')))
  }, [])

  const change = (next: Locale | 'browser') => {
    if (next === 'browser') {
      clearLocaleCookie()
      // Sans cookie, la route racine reprend la langue de la page affichée
      // (<html lang>) : on y met celle du navigateur avant de recharger.
      if (browserLocale) document.documentElement.lang = browserLocale
    } else {
      writeLocaleCookie(next)
    }
    setChoice(next)
    void router.invalidate()
  }

  const option = (value: Locale | 'browser', title: ReactNode, sub?: ReactNode, lang?: string) => (
    <label key={value} className="set-row set-row--opt">
      <input
        type="radio"
        name="langue"
        className="set-radio__input"
        checked={choice === value}
        onChange={() => change(value)}
      />
      <span className="set-radio" aria-hidden="true" />
      <span className="set-row__text">
        <span className="set-row__title" lang={lang}>
          {title}
        </span>
        {sub && <span className="set-row__sub">{sub}</span>}
      </span>
    </label>
  )

  return (
    <Section id="langue" title={t`Langue`} help={<Trans>Choix mémorisé sur cet appareil.</Trans>}>
      <div className="set-list" role="radiogroup" aria-labelledby="langue-title">
        {option(
          'browser',
          <Trans>Langue du navigateur</Trans>,
          // Nom de la langue dans sa propre langue (« English »), non traduit
          browserLocale && <span lang={browserLocale}>{LOCALES[browserLocale]}</span>,
        )}
        {(Object.keys(LOCALES) as Locale[]).map((l) => option(l, LOCALES[l], undefined, l))}
      </div>
    </Section>
  )
}

// Base partagée des corrections Open Food Facts (opt-in) : texte de
// l'arbitrage n° 1 (docs/design/arbitrages-briefs-2-3.md), export des produits.
function SharedSection() {
  const { t, i18n } = useLingui()
  const toast = useToast()
  const { shared } = Route.useLoaderData()
  const [state, setState] = useState(shared ? { enabled: shared.enabled, products: shared.products } : null)
  const [busy, setBusy] = useState(false)

  const toggle = async () => {
    if (!state) return
    setBusy(true)
    try {
      const res = await setSharedCorrections({ data: { enabled: !state.enabled } })
      setState(res)
      if (res.enabled && res.products === null) {
        toast({ kind: 'erreur', message: t`Base partagée activée, mais pas encore téléchargée` })
      }
    } catch (e) {
      toast({ kind: 'erreur', message: isNetworkError(e) ? t`Pas de connexion` : t`Le réglage n'a pas pu être enregistré` })
    } finally {
      setBusy(false)
    }
  }

  const download = async () => {
    try {
      const json = await exportProducts()
      const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }))
      const a = document.createElement('a')
      a.href = url
      a.download = 'repas-bebe-produits.json'
      a.click()
      URL.revokeObjectURL(url)
    } catch (e) {
      toast({ kind: 'erreur', message: isNetworkError(e) ? t`Pas de connexion` : t`L'export n'a pas pu être fait` })
    }
  }

  const productCount = state?.products ?? 0
  const docsUrl = `${DOCS_URL}${i18n.locale === 'fr' ? 'fr/' : ''}shared-data/`
  return (
    <Section id="base" title={t`Base partagée`}>
      <div className="set-list">
        <div className="set-shared">
          <button
            type="button"
            role="switch"
            aria-checked={!!state?.enabled}
            className="switchrow set-shared__switch"
            disabled={busy || !state}
            onClick={() => void toggle()}
          >
            <span className="switchrow__text">
              <span className="set-row__title">
                <Trans>Utiliser la base partagée</Trans>
              </span>
              <span className="set-row__sub set-row__sub--long">
                <Trans>
                  Corrections d'Open Food Facts relues par la communauté (nom, catégorie, créneau, pots par pack).
                  Désactivée, l'app ne contacte jamais le site qui la publie.
                </Trans>
                {state?.enabled && state.products !== null && (
                  <b>
                    {' '}
                    <Plural value={productCount} one="# produit corrigé." other="# produits corrigés." />
                  </b>
                )}
              </span>
            </span>
            <span className="switch" aria-hidden="true">
              <span className="switch__knob" />
            </span>
          </button>
          <div className="set-shared__links">
            <a href={docsUrl} target="_blank" rel="noreferrer">
              <Trans>En savoir plus</Trans>
              <Ico name="ext" size={16} />
            </a>
            <Button variant="link" size="sm" onClick={() => void download()}>
              <Trans>Exporter mes produits (JSON)</Trans>
            </Button>
          </div>
        </div>
      </div>
    </Section>
  )
}
