import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useI18n } from '../../i18n/I18nContext'
import { Button } from '../../shared/ui/Button'
import { ADMIN_PATHS } from '../paths'
import { useAdminAuth } from './AuthContext'
import { useAdminT } from '../i18n/useAdminT'

export function AdminChecking() {
  const a = useAdminT()
  return (
    <div className="admin-center" aria-busy="true">
      <p role="status">{a.checking}</p>
    </div>
  )
}

function VerifyError() {
  const { t } = useI18n()
  const a = useAdminT()
  const { retry, signOut } = useAdminAuth()
  return (
    <main className="admin-center">
      <div className="status-notice" role="alert">
        <h1 className="status-notice__title">{a.verifyError.title}</h1>
        <p>{a.verifyError.body}</p>
        <div className="admin-actions">
          <Button variant="secondary" size="sm" onClick={retry}>
            {t.common.retry}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => void signOut()}>
            {a.header.logout}
          </Button>
        </div>
      </div>
    </main>
  )
}

/**
 * UI guard for every /admin route except the login page. It renders protected content ONLY after the
 * Auth server has confirmed the session and `is_admin()` returned true. This is a convenience for the
 * user, not the security boundary: data access is enforced by RLS in the database.
 */
export function RequireAdmin() {
  const { state } = useAdminAuth()
  const location = useLocation()
  switch (state.status) {
    case 'admin':
      return <Outlet />
    case 'loading':
      return <AdminChecking />
    case 'verify_error':
      return <VerifyError />
    default: // signed_out | unconfigured → the login page explains why access is not possible
      return (
        <Navigate
          to={ADMIN_PATHS.login}
          replace
          state={{ from: `${location.pathname}${location.search}` }}
        />
      )
  }
}
