import {
  createRootRoute,
  HeadContent,
  Link,
  Outlet,
  Scripts,
} from '@tanstack/react-router'
import type { ReactNode } from 'react'
import appCss from '../styles.css?url'

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { title: 'Repas Bébé' },
    ],
    links: [{ rel: 'stylesheet', href: appCss }],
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
        <nav className="topnav">
          <Link to="/" activeProps={{ className: 'active' }} activeOptions={{ exact: true }}>
            🍽️ Menu
          </Link>
          <Link to="/scan" activeProps={{ className: 'active' }}>
            📷 Scanner
          </Link>
          <Link to="/stock" activeProps={{ className: 'active' }}>
            📦 Stock
          </Link>
        </nav>
        <main>{children}</main>
        <Scripts />
      </body>
    </html>
  )
}
