import { usePageTitle } from '../../shared/hooks/usePageTitle'
import { ButtonLink } from '../../shared/ui/Button'
import { ADMIN_PATHS } from '../paths'
import { useAdminT } from '../i18n/useAdminT'

export function AdminNotFoundPage() {
  const a = useAdminT()
  usePageTitle(a.notFound.title)
  return (
    <>
      <h1 className="admin-page__title">{a.notFound.title}</h1>
      <p className="admin-page__intro">{a.notFound.body}</p>
      <ButtonLink to={ADMIN_PATHS.dashboard} variant="secondary">
        {a.notFound.back}
      </ButtonLink>
    </>
  )
}
