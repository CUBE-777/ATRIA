import { useI18n } from '../../i18n/I18nContext'
import { ROUTES, localePath } from '../../i18n/paths'
import { contactRouteForService } from '../contact'
import { ButtonLink } from '../../shared/ui/Button'
import { DraftBadge } from '../../shared/ui/DraftNotice'
import type { ServiceView } from '../services'

/** Full service block for the Services page. */
export function ServiceItem({ service }: { service: ServiceView }) {
  const { lang, t } = useI18n()
  const titleId = `service-${service.id}`
  return (
    <article className="service" aria-labelledby={titleId}>
      <div className="service__head">
        <h2 id={titleId}>{service.title}</h2>
        {service.isDraft ? <DraftBadge /> : null}
      </div>
      <div className="service__body">
        {service.summary ? <p className="service__summary">{service.summary}</p> : null}
        {service.description ? <p className="muted">{service.description}</p> : null}
        {service.includes.length > 0 ? (
          <>
            <h3 className="service__includes-title">{t.common.includesHeading}</h3>
            <ul className="bullet-list">
              {service.includes.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </>
        ) : null}
        <ButtonLink to={localePath(lang, contactRouteForService(ROUTES.contact, service.slug))} variant="ghost">
          {t.common.discussService}
        </ButtonLink>
      </div>
    </article>
  )
}
