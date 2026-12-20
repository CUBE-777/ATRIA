import { useI18n } from '../../i18n/I18nContext'
import { usePageTitle } from '../../shared/hooks/usePageTitle'
import { Container } from '../../shared/ui/Container'
import { PageHeader } from '../../shared/ui/PageHeader'
import { PlaceholderNotice } from '../../shared/ui/PlaceholderNotice'

export function PortfolioPage() {
  const { t } = useI18n()
  usePageTitle(t.portfolio.title)
  return (
    <>
      <PageHeader title={t.portfolio.title} intro={t.portfolio.intro} />
      <section className="section">
        <Container>
          <p className="empty-state">{t.portfolio.empty}</p>
          <PlaceholderNotice />
        </Container>
      </section>
    </>
  )
}
