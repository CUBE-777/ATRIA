import { useI18n } from '../../i18n/I18nContext'
import { ROUTES, localePath } from '../../i18n/paths'
import { useSeo } from '../../shared/hooks/useSeo'
import { Container } from '../../shared/ui/Container'
import { DraftNotice } from '../../shared/ui/DraftNotice'
import { PageHeader } from '../../shared/ui/PageHeader'
import { CtaBand } from '../components/CtaBand'
import { SECTOR_KEYS, SECTOR_SERVICES } from '../content'

export function SolutionsPage() {
  const { lang, t } = useI18n()
  useSeo(t.seo.solutions)
  return (
    <>
      <PageHeader title={t.solutions.title} intro={t.solutions.intro} />
      <section className="section" aria-labelledby="sectors-heading">
        <Container>
          <h2 id="sectors-heading">{t.solutions.sectorsHeading}</h2>
          <DraftNotice />
          <ul className="tile-grid">
            {SECTOR_KEYS.map((key) => {
              const services = SECTOR_SERVICES[key]
              const headingId = `sector-${key}`
              return (
                <li key={key} className="tile">
                  <article aria-labelledby={headingId}>
                    <h3 id={headingId}>{t.sectors[key]}</h3>
                    <p className="muted">{t.solutions.details[key]}</p>
                    {services.length > 0 ? (
                      <>
                        <p className="tile__label">{t.common.relevantServices}</p>
                        <ul className="chip-list">
                          {services.map((service) => (
                            <li key={service} className="chip">
                              {t.serviceNames[service]}
                            </li>
                          ))}
                        </ul>
                      </>
                    ) : null}
                  </article>
                </li>
              )
            })}
          </ul>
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
