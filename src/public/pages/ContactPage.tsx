import { useSearchParams } from 'react-router-dom'
import { useI18n } from '../../i18n/I18nContext'
import { useSeo } from '../../shared/hooks/useSeo'
import { Container } from '../../shared/ui/Container'
import { PageHeader } from '../../shared/ui/PageHeader'
import { ContactChannels } from '../components/ContactChannels'
import { ContactForm } from '../components/ContactForm'
import {
  SERVICE_PARAM,
  buildServiceOptions,
  hasChannels,
  readContactChannels,
  resolveServiceParam,
} from '../contact'
import { useServices, useSettings } from '../hooks/useRemoteData'
import { buildServices } from '../services'

export function ContactPage() {
  const { lang, t } = useI18n()
  useSeo(t.seo.contact)
  const [params] = useSearchParams()
  const services = useServices()
  const settings = useSettings()

  // The five default services are always available; published services from the database are added
  // (or retitled) for the current language once loaded. The select never waits for the network.
  const views = buildServices(lang, t, services.state.status === 'ready' ? services.state.data : null)
  const options = buildServiceOptions(views)
  const requestedService = resolveServiceParam(params.get(SERVICE_PARAM), options)

  // Contact options come ONLY from the public settings: nothing is shown until they are configured.
  const channels = readContactChannels(settings.state.status === 'ready' ? settings.state.data : null)
  const showChannels = hasChannels(channels)
  // No Supabase configuration (preview/dev build): the form cannot store anything, so do not show it.
  const unavailable = settings.state.status === 'unconfigured'

  return (
    <>
      <PageHeader title={t.contact.title} intro={t.contact.intro} />
      <section className="section" aria-labelledby="contact-form-heading">
        <Container>
          <div className={showChannels ? 'contact-layout' : 'contact-layout contact-layout--single'}>
            <div className="contact-layout__form">
              <h2 id="contact-form-heading">{t.contact.formHeading}</h2>
              {unavailable ? (
                <div className="status-notice" role="note">
                  <p className="status-notice__title">{t.contact.unavailable.title}</p>
                  <p>{t.contact.unavailable.body}</p>
                </div>
              ) : (
                <ContactForm options={options} requestedService={requestedService} hasAlternatives={showChannels} />
              )}
            </div>
            {showChannels ? (
              <aside className="contact-layout__channels" aria-labelledby="contact-channels-heading">
                <h2 id="contact-channels-heading">{t.contact.channelsHeading}</h2>
                <p className="muted">{t.contact.channelsIntro}</p>
                <ContactChannels channels={channels} variant="page" />
              </aside>
            ) : null}
          </div>
        </Container>
      </section>
    </>
  )
}
