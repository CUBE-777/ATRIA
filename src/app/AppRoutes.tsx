import { Route, Routes } from 'react-router-dom'
import { AdminReserved } from '../admin/AdminReserved'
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

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<RootRedirect />} />
      <Route path="/admin/*" element={<AdminReserved />} />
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
