import { useI18n } from '../../i18n/I18nContext'
import { ROUTES, localePath } from '../../i18n/paths'
import { ButtonLink } from '../../shared/ui/Button'
import { Container } from '../../shared/ui/Container'
import { ArrowForwardIcon } from '../../shared/ui/icons'
import { useCategories, usePortfolio } from '../hooks/useRemoteData'
import { buildProjectCards } from '../portfolio'
import { ProjectCard } from './ProjectCard'

export const FEATURED_COUNT = 3

/**
 * Home block: the first published projects (database order). It renders NOTHING while loading, on
 * error, when Supabase is not configured, or when there are no published projects, so Home never
 * shows an empty or broken section (the Portfolio page owns the error/retry UI).
 */
export function FeaturedProjects() {
  const { lang, t } = useI18n()
  const portfolio = usePortfolio()
  const categories = useCategories()

  if (portfolio.state.status !== 'ready') return null
  const cards = buildProjectCards(
    lang,
    portfolio.state.data.projects,
    portfolio.state.data.images,
    categories.state.status === 'ready' ? categories.state.data : null,
  ).slice(0, FEATURED_COUNT)
  if (cards.length === 0) return null

  return (
    <section className="section section--surface" aria-labelledby="home-featured-heading">
      <Container>
        <h2 id="home-featured-heading">{t.home.featuredHeading}</h2>
        <ul className="tile-grid project-grid">
          {cards.map((project) => (
            <ProjectCard key={project.id} project={project} headingLevel={3} />
          ))}
        </ul>
        <ButtonLink to={localePath(lang, ROUTES.portfolio)} variant="ghost">
          {t.home.viewAllProjects}
          <ArrowForwardIcon />
        </ButtonLink>
      </Container>
    </section>
  )
}
