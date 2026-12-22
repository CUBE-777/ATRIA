import { useEffect } from 'react'
import { Route, Routes } from 'react-router-dom'
import { AdminLangProvider } from './AdminLangProvider'
import { AuthProvider } from './auth/AuthProvider'
import { RequireAdmin } from './auth/RequireAdmin'
import { AdminLayout } from './layout/AdminLayout'
import { AdminNotFoundPage } from './pages/AdminNotFoundPage'
import { ComingSoonPage } from './pages/ComingSoonPage'
import { DashboardPage } from './pages/DashboardPage'
import { LoginPage } from './pages/LoginPage'
import './admin.css'

/**
 * Entire admin area (/admin/*). Loaded lazily from AppRoutes so public visitors never download it
 * (code, styles or the auth provider). Public sign-up does not exist: there is no registration route.
 */
export default function AdminApp() {
  // Keep the admin out of search indexes (a header-level X-Robots-Tag is Phase 9).
  useEffect(() => {
    const meta = document.createElement('meta')
    meta.name = 'robots'
    meta.content = 'noindex, nofollow'
    document.head.appendChild(meta)
    return () => meta.remove()
  }, [])

  return (
    <AdminLangProvider>
      <AuthProvider>
        <Routes>
          <Route path="login" element={<LoginPage />} />
          <Route element={<RequireAdmin />}>
            <Route element={<AdminLayout />}>
              <Route index element={<DashboardPage />} />
              <Route path="portfolio" element={<ComingSoonPage section="portfolio" />} />
              <Route path="content" element={<ComingSoonPage section="content" />} />
              <Route path="*" element={<AdminNotFoundPage />} />
            </Route>
          </Route>
        </Routes>
      </AuthProvider>
    </AdminLangProvider>
  )
}
