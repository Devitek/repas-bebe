import { Link, useRouterState } from '@tanstack/react-router'
import { Trans, useLingui } from '@lingui/react/macro'
import { IconMenu, IconScan, IconStock } from './ui'
import { ChildSwitcher } from './profile/ChildSwitcher'

// Pages de détail : pas de barre d'onglets sur mobile (bouton retour à la place).
// La mire et les profils (/enfants…) et les Réglages en font partie.
export function isDetailPath(pathname: string): boolean {
  return (
    pathname.startsWith('/produit/') ||
    pathname.startsWith('/stock/inventaire') ||
    /^\/(enfants|reglages|plannings)(\/|$)/.test(pathname)
  )
}

// Un seul aplat accent par écran : sur les pages qui ont leur propre bouton
// principal (mire et profils : « Terminé », « Créer le profil », « Enregistrer » ;
// Réglages, comme la maquette 23b), le « Scanner » de la barre du haut passe
// en secondaire. Règle par page, pas par état (ex. la fiche produit garde le
// Scanner plein : sa barre « Enregistrer » n'apparaît qu'après une modification).
export function hasOwnPrimary(pathname: string): boolean {
  return /^\/(enfants|reglages|plannings)(\/|$)/.test(pathname)
}

// Mobile (< 900 px) : barre d'onglets en bas, Scanner en rond central.
export function TabBar() {
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const { t } = useLingui()
  if (isDetailPath(pathname)) return null
  const active = (p: string) => (p === '/' ? pathname === '/' : pathname.startsWith(p))
  return (
    <nav className="tabbar" aria-label={t`Navigation principale`}>
      <Link to="/" className={`tabbar__tab${active('/') ? ' is-active' : ''}`} aria-current={active('/') ? 'page' : undefined}>
        <span className="tabbar__pill">
          <IconMenu />
        </span>
        <Trans>Menu</Trans>
      </Link>
      <Link
        to="/scan"
        className={`tabbar__tab tabbar__tab--scan${active('/scan') ? ' is-active' : ''}`}
        aria-current={active('/scan') ? 'page' : undefined}
      >
        <span className="tabbar__fab">
          <IconScan />
        </span>
        <Trans>Scanner</Trans>
      </Link>
      <Link
        to="/stock"
        className={`tabbar__tab${active('/stock') ? ' is-active' : ''}`}
        aria-current={active('/stock') ? 'page' : undefined}
      >
        <span className="tabbar__pill">
          <IconStock />
        </span>
        <Trans>Stock</Trans>
      </Link>
    </nav>
  )
}

// Ordinateur (≥ 900 px) : barre du haut.
export function TopBar() {
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  // Les Réglages et les profils s'ouvrent depuis le Menu (retour « ‹ Menu »)
  const menuActive = pathname === '/' || /^\/(enfants|reglages|plannings)(\/|$)/.test(pathname)
  // La mire est elle-même le choix de l'enfant : pas de pilule par-dessus
  const showChild = !/^\/enfants\/?$/.test(pathname)
  const stockActive = pathname.startsWith('/stock') || pathname.startsWith('/produit/')
  const { t } = useLingui()
  return (
    <header className="topbar">
      <Link to="/" className="topbar__brand">
        {/* Nom de l'application : non traduit (comme le titre et le manifeste) */}
        Repas Bébé
      </Link>
      <nav className="topbar__tabs" aria-label={t`Navigation principale`}>
        <Link to="/" className={`topbar__tab${menuActive ? ' is-active' : ''}`} aria-current={pathname === '/' ? 'page' : undefined}>
          <Trans>Menu</Trans>
        </Link>
        <Link to="/stock" className={`topbar__tab${stockActive ? ' is-active' : ''}`} aria-current={stockActive ? 'page' : undefined}>
          <Trans>Stock</Trans>
        </Link>
      </nav>
      {showChild && (
        <div className="topbar__child">
          <ChildSwitcher place="topbar" />
        </div>
      )}
      <Link
        to="/scan"
        className={`topbar__scan${hasOwnPrimary(pathname) ? ' topbar__scan--secondary' : ''}`}
        aria-current={pathname.startsWith('/scan') ? 'page' : undefined}
      >
        <IconScan />
        <Trans>Scanner</Trans>
      </Link>
    </header>
  )
}

// Bouton retour des pages de détail : « ‹ {page précédente} ».
export function BackLink({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" className="backlink" onClick={onClick}>
      ‹ {label}
    </button>
  )
}
