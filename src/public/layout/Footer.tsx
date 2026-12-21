import { Link } from 'react-router-dom'
import { useI18n } from '../../i18n/I18nContext'
import { ROUTES, localePath } from '../../i18n/paths'
import { Container } from '../../shared/ui/Container'
import { Logo } from '../../shared/ui/Logo'
import { ContactChannels } from '../components/ContactChannels'
import type { NavKey } from '../content'
import { readContactChannels } from '../contact'
import { useSettings } from '../hooks/useRemoteData'

const FOOTER_ITEMS: { key: NavKey; route: string }[] = [
  { key: 'home', route: ROUTES.home },
  { key: 'services', route: ROUTES.services },
  { key: 'solutions', route: ROUTES.solutions },
  { key: 'portfolio', route: ROUTES.portfolio },
  { key: 'about', route: ROUTES.about },
  { key: 'contact', route: ROUTES.contact },
]

export function Footer() {
  const { lang, t } = useI18n()
  const settings = useSettings()
  // WhatsApp/email appear only once configured in the public settings (nothing is shown otherwise).
  const channels = readContactChannels(settings.state.status === 'ready' ? settings.state.data : null)
  return (
    <footer className="site-footer">
      <Container>
        <div className="site-footer__top">
          <div>
            <Logo inverse />
            <p className="site-footer__tagline">{t.brand.tagline}</p>
            <ContactChannels channels={channels} variant="footer" />
          </div>
          <nav aria-label={t.footer.navigation}>
            <ul className="footer-list">
              {FOOTER_ITEMS.map(({ key, route }) => (
                <li key={key}>
                  <Link to={localePath(lang, route)}>{t.nav[key]}</Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <p className="site-footer__legal">
          © {new Date().getFullYear()} <span dir="ltr" lang="en">{t.brand.fullName}</span>.{' '}
          {t.footer.rights}
        </p>
      </Container>
    </footer>
  )
}
