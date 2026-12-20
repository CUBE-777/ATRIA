import { useI18n } from '../../i18n/I18nContext'
import { usePageTitle } from '../../shared/hooks/usePageTitle'
import { Container } from '../../shared/ui/Container'
import { PageHeader } from '../../shared/ui/PageHeader'
import { PlaceholderNotice } from '../../shared/ui/PlaceholderNotice'

export function ContactPage() {
  const { t } = useI18n()
  usePageTitle(t.contact.title)
  return (
    <>
      <PageHeader title={t.contact.title} intro={t.contact.intro} />
      <section className="section">
        <Container>
          <PlaceholderNotice />
        </Container>
      </section>
    </>
  )
}
