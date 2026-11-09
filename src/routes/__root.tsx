import {
  createRootRoute,
  HeadContent,
  Outlet,
  Scripts,
  useRouterState,
} from '@tanstack/react-router'
import type { ReactNode } from 'react'
import tokensCss from '../styles/tokens.css?url'
import appCss from '../styles/app.css?url'
import { TabBar, TopBar, isDetailPath } from '../components/Nav'
import { ToastProvider } from '../components/ui'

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
      { rel: 'manifest', href: '/manifest.json' },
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
  return (
    <div className={`app${isDetailPath(pathname) ? ' is-detail' : ''}`}>
      <TopBar />
      <main className="app-main">{children}</main>
      <TabBar />
    </div>
  )
}
