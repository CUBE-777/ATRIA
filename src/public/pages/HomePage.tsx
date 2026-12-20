import { useI18n } from '../../i18n/I18nContext'
import { ROUTES, localePath } from '../../i18n/paths'
import { ButtonLink } from '../../shared/ui/Button'
import { Container } from '../../shared/ui/Container'
import { ArrowForwardIcon } from '../../shared/ui/icons'
import { usePageTitle } from '../../shared/hooks/usePageTitle'
import { PlaceholderNotice } from '../../shared/ui/PlaceholderNotice'
import { CardList } from '../components/CardList'
import { SERVICE_KEYS } from '../content'

export function HomePage() {
  const { lang, t } = useI18n()
  usePageTitle(t.brand.fullName)

  return (
    <>
      <section className="hero">
        <Container>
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
        </Container>
      </section>
      <section className="section">
        <Container>
          <h2>{t.home.servicesHeading}</h2>
          <CardList items={SERVICE_KEYS.map((key) => t.serviceNames[key])} />
          <PlaceholderNotice />
        </Container>
      </section>
    </>
  )
}
