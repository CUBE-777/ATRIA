import { useI18n } from '../../i18n/I18nContext'
import { ROUTES, localePath } from '../../i18n/paths'
import { useSeo } from '../../shared/hooks/useSeo'
import { Container } from '../../shared/ui/Container'
import { DraftNotice } from '../../shared/ui/DraftNotice'
import { PageHeader } from '../../shared/ui/PageHeader'
import { ErrorNotice, LoadingBlock } from '../../shared/ui/StatusNotice'
import { CtaBand } from '../components/CtaBand'
import { ServiceItem } from '../components/ServiceItem'
import { useServices } from '../hooks/useRemoteData'
import { buildServices } from '../services'

export function ServicesPage() {
  const { lang, t } = useI18n()
  useSeo(t.seo.services)
  const { state, retry } = useServices()

  const services = buildServices(lang, t, state.status === 'ready' ? state.data : null)
  const hasDraft = services.some((service) => service.isDraft)

  return (
    <>
      <PageHeader title={t.services.title} intro={t.services.intro} />
      <section className="section">
        <Container>
          {state.status === 'loading' ? (
            <LoadingBlock count={5} />
          ) : (
            <>
              {state.status === 'error' ? <ErrorNotice onRetry={retry} /> : null}
              {hasDraft ? <DraftNotice /> : null}
              <div className="service-list">
                {services.map((service) => (
                  <ServiceItem key={service.id} service={service} />
                ))}
              </div>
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
