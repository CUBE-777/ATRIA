import { Link } from 'react-router-dom'
import { usePageTitle } from '../../shared/hooks/usePageTitle'
import { ADMIN_PATHS } from '../paths'
import { useAdminT } from '../i18n/useAdminT'

/**
 * Dashboard home. Phase 6 shows structure only: no statistics, projects, customers or other business
 * data exist in the UI until the phases that own them (7 and 8).
 */
export function DashboardPage() {
  const a = useAdminT()
  const text = a.dashboard
  usePageTitle(text.title)
  const sections = [
    { key: 'portfolio', to: ADMIN_PATHS.portfolio, title: a.nav.portfolio, body: text.portfolioBody },
    { key: 'content', to: ADMIN_PATHS.content, title: a.nav.content, body: text.contentBody },
  ]
  return (
    <>
      <h1 className="admin-page__title">{text.title}</h1>
      <p className="admin-page__intro">{text.intro}</p>
      <h2 className="admin-page__subtitle">{text.sectionsTitle}</h2>
      <ul className="admin-cards">
        {sections.map((section) => (
          <li key={section.key} className="admin-card" data-placeholder="admin-section">
            <h3 className="admin-card__title">
              <Link to={section.to}>{section.title}</Link>
            </h3>
            <p>{section.body}</p>
            <p className="admin-card__status">{text.status}</p>
          </li>
        ))}
      </ul>
    </>
  )
}
