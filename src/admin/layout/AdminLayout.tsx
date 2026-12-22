import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { useI18n } from '../../i18n/I18nContext'
import { localePath } from '../../i18n/paths'
import { Button } from '../../shared/ui/Button'
import { CloseIcon, MenuIcon } from '../../shared/ui/icons'
import { Logo } from '../../shared/ui/Logo'
import { useAdminAuth } from '../auth/AuthContext'
import { ADMIN_PATHS } from '../paths'
import { AdminLangSwitcher } from './AdminLangSwitcher'
import { ContentIcon, DashboardIcon, LogoutIcon, PortfolioIcon } from './adminIcons'
import { useAdminT } from '../i18n/useAdminT'

interface NavItem {
  key: 'dashboard' | 'portfolio' | 'content'
  to: string
  icon: ReactNode
  available: boolean
}

// Portfolio (Phase 7) and Site content (Phase 8) are placeholders: the routes exist, the tools do not.
const NAV_ITEMS: NavItem[] = [
  { key: 'dashboard', to: ADMIN_PATHS.dashboard, icon: <DashboardIcon />, available: true },
  { key: 'portfolio', to: ADMIN_PATHS.portfolio, icon: <PortfolioIcon />, available: false },
  { key: 'content', to: ADMIN_PATHS.content, icon: <ContentIcon />, available: false },
]

function AccountInfo({ email }: { email: string | null }) {
  const a = useAdminT()
  return (
    <p className="admin-account">
      <span className="admin-account__label">{a.header.signedInAs}</span>
      <span className="admin-account__email" dir="ltr">
        {email ?? '—'}
      </span>
    </p>
  )
}

export function AdminLayout() {
  const { t, lang } = useI18n()
  const a = useAdminT()
  const { state, signOut } = useAdminAuth()
  const { pathname } = useLocation()
  // The drawer is bound to the path it was opened on, so any navigation (links, back button) closes it.
  const [openAt, setOpenAt] = useState<string | null>(null)
  const [signingOut, setSigningOut] = useState(false)
  const open = openAt === pathname
  const toggleRef = useRef<HTMLButtonElement>(null)
  const sidebarRef = useRef<HTMLElement>(null)

  useEffect(() => {
    if (open) sidebarRef.current?.querySelector<HTMLElement>('a')?.focus()
  }, [open])

  if (state.status !== 'admin') return null
  const email = state.email

  const close = (restoreFocus: boolean) => {
    setOpenAt(null)
    if (restoreFocus) toggleRef.current?.focus()
  }
  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === 'Escape' && open) close(true)
  }
  const onLogout = async () => {
    setSigningOut(true)
    await signOut()
  }

  return (
    <div className="admin" onKeyDown={onKeyDown}>
      <a className="skip-link" href="#admin-main">
        {t.common.skipToContent}
      </a>

      <aside
        id="admin-sidebar"
        ref={sidebarRef}
        className="admin-sidebar"
        data-open={open ? 'true' : 'false'}
      >
        <div className="admin-sidebar__brand">
          <Logo inverse />
          <button
            type="button"
            className="admin-sidebar__close"
            aria-label={t.common.closeMenu}
            onClick={() => close(true)}
          >
            <CloseIcon />
          </button>
        </div>
        <nav aria-label={a.nav.label}>
          <ul className="admin-nav">
            {NAV_ITEMS.map((item) => (
              <li key={item.key}>
                <NavLink to={item.to} end onClick={() => close(false)}>
                  {item.icon}
                  <span className="admin-nav__label">{a.nav[item.key]}</span>
                  {!item.available && <span className="admin-nav__soon">{a.nav.soon}</span>}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <div className="admin-sidebar__extras">
          <AccountInfo email={email} />
          <AdminLangSwitcher />
          <Link className="admin-sidebar__site" to={localePath(lang)}>
            {a.header.viewSite}
          </Link>
        </div>
      </aside>
      {open && <div className="admin-backdrop" aria-hidden="true" onClick={() => close(true)} />}

      <div className="admin-body">
        <header className="admin-header">
          <button
            ref={toggleRef}
            type="button"
            className="nav-toggle admin-toggle"
            aria-expanded={open}
            aria-controls="admin-sidebar"
            aria-label={open ? t.common.closeMenu : t.common.openMenu}
            onClick={() => setOpenAt(open ? null : pathname)}
          >
            {open ? <CloseIcon /> : <MenuIcon />}
          </button>
          <div className="admin-header__spacer" />
          <div className="admin-header__desktop">
            <AccountInfo email={email} />
            <AdminLangSwitcher />
            <Link className="admin-header__site" to={localePath(lang)}>
              {a.header.viewSite}
            </Link>
          </div>
          <Button variant="secondary" size="sm" className="admin-logout" onClick={onLogout} disabled={signingOut}>
            <LogoutIcon />
            {signingOut ? a.header.loggingOut : a.header.logout}
          </Button>
        </header>
        <main id="admin-main" className="admin-main" tabIndex={-1}>
          <Outlet />
        </main>
      </div>
    </div>
  )
}
