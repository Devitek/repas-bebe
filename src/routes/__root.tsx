import {
  createRootRoute,
  HeadContent,
  Outlet,
  Scripts,
  useRouterState,
} from '@tanstack/react-router'
import type { ReactNode } from 'react'
import legacyCss from '../styles.css?url'
import tokensCss from '../styles/tokens.css?url'
import appCss from '../styles/app.css?url'
import { TabBar, TopBar, isDetailPath } from '../components/Nav'
import { ToastProvider } from '../components/ui'

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' },
      { name: 'theme-color', content: '#faf6f0' },
      { title: 'Repas Bébé' },
    ],
    links: [
      { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
      { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossOrigin: 'anonymous' },
      { rel: 'stylesheet', href: tokensCss },
      { rel: 'stylesheet', href: legacyCss },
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
