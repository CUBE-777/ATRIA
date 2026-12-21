import { useI18n } from '../../i18n/I18nContext'
import { ChatIcon, ExternalIcon, MailIcon } from '../../shared/ui/icons'
import { hasChannels, type ContactChannels as Channels } from '../contact'

interface ContactChannelsProps {
  channels: Channels
  /** `page`: buttons on the Contact page. `footer`: compact links on the dark footer. */
  variant: 'page' | 'footer'
}

/**
 * WhatsApp and email options, built only from the public settings. Renders nothing when neither is
 * configured, and each option is omitted when its own setting is empty/invalid.
 */
export function ContactChannels({ channels, variant }: ContactChannelsProps) {
  const { t } = useI18n()
  if (!hasChannels(channels)) return null
  const { whatsapp, email } = channels
  const page = variant === 'page'

  return (
    <ul className={page ? 'channels' : 'channels channels--footer'} aria-label={t.contact.channelsHeading}>
      {whatsapp ? (
        <li>
          <a
            className={page ? 'btn btn--secondary btn--md channel-btn' : 'channel-link'}
            href={whatsapp.url}
            target="_blank"
            rel="noopener noreferrer"
          >
            <ChatIcon />
            <span className="channel__text">
              <span>{t.contact.whatsappLabel}</span>
              <bdi className="channel__value" dir="ltr">
                {whatsapp.display}
              </bdi>
            </span>
            {page ? <ExternalIcon /> : null}
            <span className="sr-only">{t.common.opensInNewTab}</span>
          </a>
        </li>
      ) : null}
      {email ? (
        <li>
          <a
            className={page ? 'btn btn--secondary btn--md channel-btn' : 'channel-link'}
            href={email.url}
          >
            <MailIcon />
            <span className="channel__text">
              <span>{t.contact.emailLabel}</span>
              <bdi className="channel__value" dir="ltr">
                {email.address}
              </bdi>
            </span>
          </a>
        </li>
      ) : null}
    </ul>
  )
}
