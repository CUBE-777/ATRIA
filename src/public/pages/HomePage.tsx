import { Link } from 'react-router-dom'
import { useI18n } from '../../i18n/I18nContext'
import { ROUTES, localePath } from '../../i18n/paths'
import { useSeo } from '../../shared/hooks/useSeo'
import { ButtonLink } from '../../shared/ui/Button'
import { Container } from '../../shared/ui/Container'
import { DraftNotice } from '../../shared/ui/DraftNotice'
import { ArrowForwardIcon } from '../../shared/ui/icons'
import { ErrorNotice, LoadingBlock } from '../../shared/ui/StatusNotice'
import { CtaBand } from '../components/CtaBand'
import { FeaturedProjects } from '../components/FeaturedProjects'
import { PILLAR_KEYS, SECTOR_KEYS } from '../content'
import { useServices } from '../hooks/useRemoteData'
import { buildServices } from '../services'

export function HomePage() {
  const { lang, t } = useI18n()
  useSeo(t.seo.home)
  const { state, retry } = useServices()
  const services = buildServices(lang, t, state.status === 'ready' ? state.data : null)

  return (
    <>
      <section className="hero">
        <Container className="hero__grid">
          <div>
          <h1>{t.brand.tagline}</h1>
          <p className="lead">{t.home.lead}</p>
          <div className="hero__actions">
            <ButtonLink to={localePath(lang, ROUTES.services)} size="lg">
              {t.home.ctaServices}
              <ArrowForwardIcon />
            </ButtonLink>
            <ButtonLink to={localePath(lang, ROUTES.contact)} size="lg" variant="secondary" className="btn--on-dark">
              {t.home.ctaContact}
            </ButtonLink>
          </div>
          </div>
          <div className="hero__art" aria-hidden="true">
            <img className="hero__mark" src="/brand/atria-mark-mono-white.svg" alt="" />
            <div className="hero__sheet">
              <img src="/brand/atria-horizontal-on-light.svg" alt="" />
            </div>
          </div>
        </Container>
      </section>

      <section className="section studio-index" aria-labelledby="home-services-heading">
        <Container>
          <h2 id="home-services-heading">{t.home.servicesHeading}</h2>
          <p className="lead section__intro">{t.home.servicesIntro}</p>
          {state.status !== 'loading' && services.some((service) => service.isDraft) ? <DraftNotice /> : null}
          {state.status === 'loading' ? (
            <LoadingBlock count={5} />
          ) : (
            <>
              {state.status === 'error' ? <ErrorNotice onRetry={retry} /> : null}
              <ul className="index-list">
                {services.map((service) => (
                  <li key={service.id} className="index-row">
                    <h3>
                      <Link className="tile__link" to={localePath(lang, ROUTES.services)}>
                        {service.title}
                      </Link>
                    </h3>
                    {service.summary ? <p className="muted">{service.summary}</p> : null}
                  </li>
                ))}
              </ul>
            </>
          )}
          <ButtonLink to={localePath(lang, ROUTES.services)} variant="ghost">
            {t.home.viewAllServices}
            <ArrowForwardIcon />
          </ButtonLink>
        </Container>
      </section>

      <section className="section section--surface" aria-labelledby="home-pillars-heading">
        <Container>
          <h2 id="home-pillars-heading">{t.home.pillarsHeading}</h2>
          <ol className="steps">
            {PILLAR_KEYS.map((key) => (
              <li key={key}>
                <h3>{t.home.pillars[key].title}</h3>
                <p>{t.home.pillars[key].body}</p>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      <section className="section studio-sectors" aria-labelledby="home-sectors-heading">
        <Container>
          <h2 id="home-sectors-heading">{t.solutions.sectorsHeading}</h2>
          <p className="lead section__intro">{t.home.sectorsIntro}</p>
          <ul className="sector-list">
            {SECTOR_KEYS.map((key) => (
              <li key={key}>
                {t.sectors[key]}
              </li>
            ))}
          </ul>
          <ButtonLink to={localePath(lang, ROUTES.solutions)} variant="ghost">
            {t.home.viewAllSolutions}
            <ArrowForwardIcon />
          </ButtonLink>
        </Container>
      </section>

      <FeaturedProjects />

      <CtaBand
        title={t.home.ctaBandTitle}
        body={t.home.ctaBandBody}
        to={localePath(lang, ROUTES.contact)}
        label={t.home.ctaContact}
      />
    </>
  )
}
