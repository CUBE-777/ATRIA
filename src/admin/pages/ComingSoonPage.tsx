import { usePageTitle } from '../../shared/hooks/usePageTitle'
import { useAdminT } from '../i18n/useAdminT'

/** Navigation placeholder for sections owned by later phases. Contains no functionality. */
export function ComingSoonPage({ section }: { section: 'portfolio' | 'content' }) {
  const a = useAdminT()
  const title = a.nav[section]
  usePageTitle(title)
  return (
    <>
      <h1 className="admin-page__title">{title}</h1>
      <div className="status-notice" data-placeholder="admin-section">
        <p className="status-notice__title">{a.nav.soon}</p>
        <p>{a.comingSoon.body}</p>
      </div>
    </>
  )
}
