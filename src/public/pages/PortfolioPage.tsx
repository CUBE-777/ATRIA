import { ROUTES, localePath } from '../../i18n/paths'
import { useSearchParams } from 'react-router-dom'
import { useI18n } from '../../i18n/I18nContext'
import { useSeo } from '../../shared/hooks/useSeo'
import { Container } from '../../shared/ui/Container'
import { PageHeader } from '../../shared/ui/PageHeader'
import { ErrorNotice, LoadingBlock } from '../../shared/ui/StatusNotice'
import { CtaBand } from '../components/CtaBand'
import { ProjectCard } from '../components/ProjectCard'
import { useCategories, usePortfolio } from '../hooks/useRemoteData'
import { buildCategoryFilters, buildProjectCards, filterCards, resolveFilter } from '../portfolio'

export const CATEGORY_PARAM = 'category'

export function PortfolioPage() {
  const { lang, t } = useI18n()
  useSeo(t.seo.portfolio)
  const portfolio = usePortfolio()
  const categories = useCategories()
  const [params, setParams] = useSearchParams()

  const ready = portfolio.state.status === 'ready' ? portfolio.state.data : null
  // If categories fail to load the projects are still listed (just without filters).
  const categoryRows = categories.state.status === 'ready' ? categories.state.data : null
  const cards = ready ? buildProjectCards(lang, ready.projects, ready.images, categoryRows) : []
  const filters = buildCategoryFilters(lang, cards, categoryRows)
  const active = resolveFilter(params.get(CATEGORY_PARAM), filters)
  const visible = filterCards(cards, active)

  const select = (slug: string | null) => {
    const next = new URLSearchParams(params)
    if (slug) next.set(CATEGORY_PARAM, slug)
    else next.delete(CATEGORY_PARAM)
    setParams(next, { replace: true })
  }

  // Wait for categories as well, so the filter bar and the list appear together.
  const loading = portfolio.state.status === 'loading' || (ready !== null && categories.state.status === 'loading')

  return (
    <>
      <PageHeader title={t.portfolio.title} intro={t.portfolio.intro} />
      <section className="section">
        <Container>
          {loading ? (
            <LoadingBlock count={6} tall />
          ) : portfolio.state.status === 'error' ? (
            <ErrorNotice onRetry={portfolio.retry} body={t.portfolio.errorBody} />
          ) : cards.length === 0 ? (
            <p className="empty-state">{t.portfolio.empty}</p>
          ) : (
            <>
              {filters.length > 0 ? (
                <div className="filter-bar" role="group" aria-label={t.portfolio.filterLabel}>
                  <button type="button" className="filter-btn" aria-pressed={active === null} onClick={() => select(null)}>
                    {t.portfolio.filterAll}
                  </button>
                  {filters.map((filter) => (
                    <button
                      key={filter.id}
                      type="button"
                      className="filter-btn"
                      aria-pressed={active?.id === filter.id}
                      onClick={() => select(filter.slug)}
                    >
                      {filter.name}
                    </button>
                  ))}
                </div>
              ) : null}
              <ul className="tile-grid project-grid">
                {visible.map((project) => (
                  <ProjectCard key={project.id} project={project} />
                ))}
              </ul>
            </>
          )}
        </Container>
      </section>
      <CtaBand
        title={t.home.ctaBandTitle}
        body={t.home.ctaBandBody}
        to={localePath(lang, ROUTES.contact)}
        label={t.home.ctaContact}
      />
    </>
  )
}
