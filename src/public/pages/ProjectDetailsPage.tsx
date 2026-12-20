import type { ReactNode } from 'react'
import { useParams } from 'react-router-dom'
import { useI18n } from '../../i18n/I18nContext'
import { ROUTES, localePath } from '../../i18n/paths'
import { usePageTitle } from '../../shared/hooks/usePageTitle'
import { useSeo } from '../../shared/hooks/useSeo'
import { ButtonLink } from '../../shared/ui/Button'
import { Container } from '../../shared/ui/Container'
import { ArrowBackIcon, ExternalIcon } from '../../shared/ui/icons'
import { ErrorNotice, LoadingBlock } from '../../shared/ui/StatusNotice'
import { CtaBand } from '../components/CtaBand'
import { MediaImage } from '../components/MediaImage'
import { useCategories, useProjectDetail } from '../hooks/useRemoteData'
import { buildProjectView, excerpt, type ProjectView } from '../portfolio'
import { NotFoundPage } from './NotFoundPage'

function BackLink() {
  const { lang, t } = useI18n()
  return (
    <ButtonLink to={localePath(lang, ROUTES.portfolio)} variant="ghost">
      <ArrowBackIcon />
      {t.common.backToPortfolio}
    </ButtonLink>
  )
}

function ProjectStatus({ children }: { children: ReactNode }) {
  const { t } = useI18n()
  usePageTitle(t.project.title)
  return (
    <section className="section">
      <Container>
        <BackLink />
        {children}
      </Container>
    </section>
  )
}

function Paragraphs({ items }: { items: string[] }) {
  return (
    <div className="prose">
      {items.map((text, index) => (
        <p key={index}>{text}</p>
      ))}
    </div>
  )
}

function ProjectContent({ project }: { project: ProjectView }) {
  const { lang, t } = useI18n()
  useSeo({
    title: `${project.title} | ${t.brand.name}`,
    description: excerpt(project.description[0] ?? null) ?? t.seo.portfolio.description,
  })

  return (
    <>
      <section className="page-header project-header">
        <Container>
          <BackLink />
          {project.categoryName ? <p className="project-header__category">{project.categoryName}</p> : null}
          <h1>{project.title}</h1>
        </Container>
      </section>

      {project.images.length > 0 ? (
        <section className="section project-gallery" aria-labelledby="project-gallery-heading">
          <Container>
            <h2 id="project-gallery-heading" className="sr-only">
              {t.project.galleryHeading}
            </h2>
            <ul className="gallery">
              {project.images.map((image) => (
                <li key={image.id} className="gallery__item">
                  <MediaImage image={image} className={image.width && image.height ? undefined : 'gallery__img--auto'} />
                </li>
              ))}
            </ul>
          </Container>
        </section>
      ) : null}

      <section className="section" aria-label={t.project.title}>
        <Container>
          <div className="project-details">
            <div className="project-details__main">
              {project.description.length > 0 ? (
                <div className="project-block">
                  <h2>{t.project.overviewHeading}</h2>
                  <Paragraphs items={project.description} />
                </div>
              ) : null}
              {project.challenge.length > 0 ? (
                <div className="project-block">
                  <h2>{t.project.challengeHeading}</h2>
                  <Paragraphs items={project.challenge} />
                </div>
              ) : null}
              {project.solution.length > 0 ? (
                <div className="project-block">
                  <h2>{t.project.solutionHeading}</h2>
                  <Paragraphs items={project.solution} />
                </div>
              ) : null}
              {project.deliverables.length > 0 ? (
                <div className="project-block">
                  <h2>{t.project.deliverablesHeading}</h2>
                  <ul className="bullet-list">
                    {project.deliverables.map((item, index) => (
                      <li key={index}>{item}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>

            {project.categoryName || project.clientName || project.technologies.length > 0 || project.projectUrl ? (
              <aside className="project-details__side" aria-label={t.project.infoHeading}>
                <dl className="project-meta">
                  {project.categoryName ? (
                    <div>
                      <dt>{t.project.categoryLabel}</dt>
                      <dd>{project.categoryName}</dd>
                    </div>
                  ) : null}
                  {project.clientName ? (
                    <div>
                      <dt>{t.project.clientLabel}</dt>
                      <dd>
                        <bdi>{project.clientName}</bdi>
                      </dd>
                    </div>
                  ) : null}
                  {project.technologies.length > 0 ? (
                    <div>
                      <dt>{t.project.technologiesLabel}</dt>
                      <dd>
                        <ul className="chip-list">
                          {project.technologies.map((tech, index) => (
                            <li key={index} className="chip">
                              <bdi>{tech}</bdi>
                            </li>
                          ))}
                        </ul>
                      </dd>
                    </div>
                  ) : null}
                </dl>
                {project.projectUrl ? (
                  <a className="btn btn--secondary btn--md" href={project.projectUrl} target="_blank" rel="noopener noreferrer">
                    {t.project.visitWebsite}
                    <ExternalIcon />
                  </a>
                ) : null}
              </aside>
            ) : null}
          </div>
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

export function ProjectDetailsPage() {
  const { lang, t } = useI18n()
  const { slug = '' } = useParams()
  const detail = useProjectDetail(slug)
  const categories = useCategories()

  if (detail.state.status === 'loading' || (detail.state.status === 'ready' && detail.state.data && categories.state.status === 'loading')) {
    return (
      <ProjectStatus>
        <LoadingBlock count={1} tall />
      </ProjectStatus>
    )
  }
  if (detail.state.status === 'error') {
    return (
      <ProjectStatus>
        <ErrorNotice onRetry={detail.retry} body={t.project.errorBody} />
      </ProjectStatus>
    )
  }
  // Not configured, unknown slug (or unpublished: the public view never returns it) → language-aware 404.
  if (detail.state.status === 'unconfigured' || detail.state.data === null) return <NotFoundPage />

  const view = buildProjectView(lang, detail.state.data, categories.state.status === 'ready' ? categories.state.data : null)
  if (!view) return <NotFoundPage />
  return <ProjectContent key={view.id} project={view} />
}
