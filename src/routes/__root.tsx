import {
  createRootRoute,
  HeadContent,
  Link,
  Outlet,
  Scripts,
  useRouter,
  useRouterState,
} from '@tanstack/react-router'
import { useEffect } from 'react'
import type { ReactNode } from 'react'
import tokensCss from '../styles/tokens.css?url'
import appCss from '../styles/app.css?url'
import { TabBar, TopBar, isDetailPath } from '../components/Nav'
import { Banner, Button, EmptyState, ToastProvider } from '../components/ui'
import { buttonClass } from '../components/ui/Button'
import { registerServiceWorker, useCachePageForOffline, useOnline } from '../lib/pwa'
import { isNetworkError } from '../lib/errors'

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' },
      // = --fond (une balise meta ne peut pas lire une variable CSS)
      { name: 'theme-color', content: '#faf6f0' },
      { title: 'Repas Bébé' },
      { name: 'description', content: 'Le stock de petits pots et le menu de la semaine, midi et soir.' },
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
  }),
  component: Outlet,
  shellComponent: Document,
  errorComponent: PageError,
})

function Document({ children }: { children: ReactNode }) {
  return (
    <html lang="fr">
      <head>
        <HeadContent />
      </head>
      <body>
        <ToastProvider>
          <AppFrame>{children}</AppFrame>
        </ToastProvider>
        <Scripts />
      </body>
    </html>
  )
}

function AppFrame({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const href = useRouterState({ select: (s) => s.location.href })
  const online = useOnline()
  useEffect(registerServiceWorker, [])
  useCachePageForOffline(href)
  return (
    <div className={`app${isDetailPath(pathname) ? ' is-detail' : ''}`}>
      <TopBar />
      {!online && (
        <div className="offline-bar">
          <Banner kind="info" lead="Hors connexion.">
            Tu consultes la dernière version enregistrée. Les modifications seront possibles au retour du réseau.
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
  const router = useRouter()
  const offline = isNetworkError(error) || (typeof navigator !== 'undefined' && !navigator.onLine)
  return (
    <div className="page page--error">
      <EmptyState
        illustration="menu"
        title={offline ? 'Pas de connexion' : "Cette page n'a pas pu s'afficher"}
        action={<Button size="xl" block onClick={() => void router.invalidate()}>Réessayer</Button>}
        secondary={
          <Link to="/" className={buttonClass('link', 'md')}>
            Ouvrir le menu
          </Link>
        }
      >
        {offline
          ? "Cette page n'a pas encore été enregistrée pour être consultée hors ligne. Le menu de la semaine, lui, reste disponible."
          : 'Réessaie dans un instant.'}
      </EmptyState>
    </div>
  )
}
