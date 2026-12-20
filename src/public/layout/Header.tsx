import { useRef, useState, type KeyboardEvent, type MouseEvent } from 'react'
import { NavLink } from 'react-router-dom'
import { useI18n } from '../../i18n/I18nContext'
import { ROUTES, localePath } from '../../i18n/paths'
import { ButtonLink } from '../../shared/ui/Button'
import { CloseIcon, MenuIcon } from '../../shared/ui/icons'
import { Container } from '../../shared/ui/Container'
import { Logo } from '../../shared/ui/Logo'
import type { NavKey } from '../content'
import { LanguageSwitcher } from './LanguageSwitcher'

const NAV_ITEMS: { key: NavKey; route: string }[] = [
  { key: 'home', route: ROUTES.home },
  { key: 'services', route: ROUTES.services },
  { key: 'solutions', route: ROUTES.solutions },
  { key: 'portfolio', route: ROUTES.portfolio },
  { key: 'about', route: ROUTES.about },
]

function NavLinks() {
  const { lang, t } = useI18n()
  return (
    <ul className="nav-list">
      {NAV_ITEMS.map(({ key, route }) => (
        <li key={key}>
          <NavLink to={localePath(lang, route)} end={route === ROUTES.home}>
            {t.nav[key]}
          </NavLink>
        </li>
      ))}
    </ul>
  )
}

export function Header() {
  const { lang, t } = useI18n()
  const [open, setOpen] = useState(false)
  const toggleRef = useRef<HTMLButtonElement>(null)

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === 'Escape' && open) {
      setOpen(false)
      toggleRef.current?.focus()
    }
  }

  // Close the mobile panel when any link inside it is used (navigation or language switch).
  const onPanelClick = (event: MouseEvent<HTMLElement>) => {
    if ((event.target as HTMLElement).closest('a')) setOpen(false)
  }

  return (
    <header className="site-header" onKeyDown={onKeyDown}>
      <Container className="site-header__bar">
        <Logo />

        <nav className="nav-desktop" aria-label={t.common.mainNavigation}>
          <NavLinks />
        </nav>

        <div className="site-header__actions">
          <div className="nav-desktop">
            <LanguageSwitcher />
            <ButtonLink to={localePath(lang, ROUTES.contact)} size="sm">
              {t.nav.contact}
            </ButtonLink>
          </div>
          <button
            ref={toggleRef}
            type="button"
            className="nav-toggle"
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? t.common.closeMenu : t.common.openMenu}
            onClick={() => setOpen((value) => !value)}
          >
            {open ? <CloseIcon /> : <MenuIcon />}
          </button>
        </div>
      </Container>

      <div id="mobile-nav" className="mobile-panel" hidden={!open} onClick={onPanelClick}>
        <Container>
          <nav aria-label={t.common.mainNavigation}>
            <NavLinks />
          </nav>
          <LanguageSwitcher />
          <ButtonLink to={localePath(lang, ROUTES.contact)} className="mobile-panel__cta">
            {t.nav.contact}
          </ButtonLink>
        </Container>
      </div>
    </header>
  )
}
