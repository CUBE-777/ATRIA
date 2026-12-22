import { lazy, Suspense } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import { AboutPage } from '../public/pages/AboutPage'
import { ContactPage } from '../public/pages/ContactPage'
import { HomePage } from '../public/pages/HomePage'
import { NotFoundPage } from '../public/pages/NotFoundPage'
import { PortfolioPage } from '../public/pages/PortfolioPage'
import { ProjectDetailsPage } from '../public/pages/ProjectDetailsPage'
import { ServicesPage } from '../public/pages/ServicesPage'
import { SolutionsPage } from '../public/pages/SolutionsPage'
import { LangLayout } from './LangLayout'
import { RootRedirect } from './RootRedirect'

// Admin is a separate lazy chunk (own JS + CSS): public visitors never download it.
const AdminApp = lazy(() => import('../admin/AdminApp'))

/**
 * /admin and everything under it. Checked BEFORE the public route tree because React Router ranks
 * `/:lang/portfolio` (dynamic + static segment) above `/admin/*`, so `/admin/portfolio` would otherwise be
 * swallowed by the public site's language route and redirected to /ar.
 */
const isAdminPath = (pathname: string) => /^\/admin(\/|$)/i.test(pathname)

export function AppRoutes() {
  const { pathname } = useLocation()
  if (isAdminPath(pathname)) {
    return (
      <Routes>
        <Route
          path="/admin/*"
          element={
            <Suspense fallback={<div aria-busy="true" />}>
              <AdminApp />
            </Suspense>
          }
        />
      </Routes>
    )
  }
  return (
    <Routes>
      <Route path="/" element={<RootRedirect />} />
      <Route path="/:lang" element={<LangLayout />}>
        <Route index element={<HomePage />} />
        <Route path="services" element={<ServicesPage />} />
        <Route path="solutions" element={<SolutionsPage />} />
        <Route path="portfolio" element={<PortfolioPage />} />
        <Route path="portfolio/:slug" element={<ProjectDetailsPage />} />
        <Route path="about" element={<AboutPage />} />
        <Route path="contact" element={<ContactPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}
