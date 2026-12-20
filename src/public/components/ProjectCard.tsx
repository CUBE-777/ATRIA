import { Link } from 'react-router-dom'
import { useI18n } from '../../i18n/I18nContext'
import { ROUTES, localePath } from '../../i18n/paths'
import type { ProjectCardView } from '../portfolio'
import { MediaImage } from './MediaImage'

/** Whole card is clickable through the title link (same pattern as the service tiles). */
export function ProjectCard({ project, headingLevel = 2 }: { project: ProjectCardView; headingLevel?: 2 | 3 }) {
  const { lang } = useI18n()
  const Heading = headingLevel === 2 ? 'h2' : 'h3'
  return (
    <li className="tile tile--link project-card">
      <div className="project-card__media">
        {project.cover ? (
          <MediaImage image={project.cover} />
        ) : (
          <div className="project-card__empty" aria-hidden="true" />
        )}
      </div>
      <div className="project-card__body">
        {project.categoryName ? <p className="project-card__category">{project.categoryName}</p> : null}
        <Heading>
          <Link className="tile__link" to={`${localePath(lang, ROUTES.portfolio)}/${encodeURIComponent(project.slug)}`}>
            {project.title}
          </Link>
        </Heading>
        {project.description ? <p className="muted project-card__description">{project.description}</p> : null}
      </div>
    </li>
  )
}
