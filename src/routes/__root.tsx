import {
  createRootRoute,
  redirect,
  HeadContent,
  Link,
  Outlet,
  Scripts,
  useRouter,
  useRouterState,
} from '@tanstack/react-router'
import { useEffect, useMemo } from 'react'
import type { ReactNode } from 'react'
import { createIsomorphicFn } from '@tanstack/react-start'
import { I18nProvider } from '@lingui/react'
import { Trans, useLingui } from '@lingui/react/macro'
import { t } from '@lingui/core/macro'
import tokensCss from '../styles/tokens.css?url'
import appCss from '../styles/app.css?url'
import { TabBar, TopBar, isDetailPath } from '../components/Nav'
import { Banner, Button, EmptyState, ToastProvider } from '../components/ui'
import { buttonClass } from '../components/ui/Button'
import { registerServiceWorker, useCachePageForOffline, useOnline } from '../lib/pwa'
import { isNetworkError } from '../lib/errors'
import { createI18n, pickLocale, readLocaleCookie } from '../lib/i18n'
import type { Locale } from '../lib/i18n'
import { requestLocale } from '../server/i18n-server'
import { isChildFreePath, loadProfile } from '../lib/profile'

// Langue de l'interface : cookie du choix manuel, sinon Accept-Language
// (serveur) ; dans le navigateur, le cookie ou la langue de la page rendue.
const getLocale = createIsomorphicFn()
  .server((): Locale => requestLocale())
  .client((): Locale => {
    // Sans choix manuel : la langue du navigateur (comme Accept-Language côté serveur)
    return readLocaleCookie(document.cookie) ?? pickLocale(null, navigator.languages.join(','))
  })

export const Route = createRootRoute({
  // Langue et profils. Plusieurs enfants et aucun choisi (nouvelle session) :
  // la mire d'abord, sauf pour les pages qui n'en dépendent pas (scan…).
  beforeLoad: async ({ location }) => {
    const locale = getLocale()
    const profile = await loadProfile()
    if (profile.needsChoice && !isChildFreePath(location.pathname)) {
      throw redirect({ to: '/enfants', search: { redirect: location.href } })
    }
    return { locale, profile }
  },
  head: ({ match }) => {
    // Contexte sans langue si beforeLoad a échoué (base injoignable) : la page
    // d'erreur doit quand même s'afficher
    const i18n = createI18n(match.context.locale ?? getLocale())
    return {
      meta: [
        { charSet: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' },
        // = --fond (une balise meta ne peut pas lire une variable CSS)
        { name: 'theme-color', content: '#faf6f0' },
        { title: 'Repas Bébé' },
        { name: 'description', content: t(i18n)`Le stock de petits pots et le menu de la semaine, midi et soir.` },
        // Application installable (Android / iOS)
        { name: 'mobile-web-app-capable', content: 'yes' },
        { name: 'apple-mobile-web-app-capable', content: 'yes' },
        { name: 'apple-mobile-web-app-title', content: 'Repas Bébé' },
        { name: 'apple-mobile-web-app-status-bar-style', content: 'default' },
      ],
      links: [
        // use-credentials : derrière un proxy d'authentification par cookie, le
        // navigateur chargerait sinon le manifeste sans cookie (redirection
        // vers la page de connexion) et l'app ne serait plus installable.
        { rel: 'manifest', href: '/manifest.json', crossOrigin: 'use-credentials' },
        { rel: 'icon', type: 'image/png', sizes: '32x32', href: '/favicon-32.png' },
        { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' },
        { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossOrigin: 'anonymous' },
        { rel: 'stylesheet', href: tokensCss },
        { rel: 'stylesheet', href: appCss },
      ],
    }
  },
  component: Outlet,
  shellComponent: Document,
  errorComponent: PageError,
})

function Document({ children }: { children: ReactNode }) {
  const context = Route.useRouteContext()
  // Absente si beforeLoad a échoué, malgré le type
  const locale = context.locale ?? getLocale()
  const i18n = useMemo(() => createI18n(locale), [locale])
  return (
    <html lang={locale}>
      <head>
        <HeadContent />
      </head>
      <body>
        <I18nProvider i18n={i18n}>
          <ToastProvider>
            <AppFrame>{children}</AppFrame>
          </ToastProvider>
        </I18nProvider>
        <Scripts />
      </body>
    </html>
  )
}

function AppFrame({ children }: { children: ReactNode }) {
  const { t } = useLingui()
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const href = useRouterState({ select: (s) => s.location.href })
  const router = useRouter()
  // Serveur de nouveau joignable : la page affichée était peut-être une copie
  const online = useOnline(href, () => void router.invalidate())
  useEffect(registerServiceWorker, [])
  useCachePageForOffline(href)
  return (
    <div className={`app${isDetailPath(pathname) ? ' is-detail' : ''}`}>
      {/* La mire a son propre en-tête (logo) : pas de barre du haut */}
      {!/^\/enfants\/?$/.test(pathname) && <TopBar />}
      {!online && (
        <div className="offline-bar">
          <Banner kind="info" lead={t`Hors connexion.`}>
            <Trans>Tu consultes la dernière version enregistrée. Les modifications seront possibles au retour du réseau.</Trans>
          </Banner>
        </div>
      )}
      <main className="app-main">{children}</main>
      <TabBar />
    </div>
  )
}

// Page qui n'a pas pu se charger (ex. hors connexion et jamais consultée).
function PageError({ error }: { error: unknown }) {
  const { t } = useLingui()
  const router = useRouter()
  const offline = isNetworkError(error) || (typeof navigator !== 'undefined' && !navigator.onLine)
  return (
    <div className="page page--error">
      <EmptyState
        illustration="menu"
        title={offline ? t`Pas de connexion` : t`Cette page n'a pas pu s'afficher`}
        action={
          <Button size="xl" block onClick={() => void router.invalidate()}>
            <Trans>Réessayer</Trans>
          </Button>
        }
        secondary={
          <Link to="/" className={buttonClass('link', 'md')}>
            <Trans>Ouvrir le menu</Trans>
          </Link>
        }
      >
        {offline
          ? t`Cette page n'a pas encore été enregistrée pour être consultée hors ligne. Le menu de la semaine, lui, reste disponible.`
          : t`Réessaie dans un instant.`}
      </EmptyState>
    </div>
  )
}
