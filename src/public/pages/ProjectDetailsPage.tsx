import { useParams } from 'react-router-dom'
import { useI18n } from '../../i18n/I18nContext'
import { ROUTES, localePath } from '../../i18n/paths'
import { usePageTitle } from '../../shared/hooks/usePageTitle'
import { ButtonLink } from '../../shared/ui/Button'
import { Container } from '../../shared/ui/Container'
import { ArrowBackIcon } from '../../shared/ui/icons'
import { PageHeader } from '../../shared/ui/PageHeader'
import { PlaceholderNotice } from '../../shared/ui/PlaceholderNotice'

export function ProjectDetailsPage() {
  const { lang, t } = useI18n()
  const { slug } = useParams()
  usePageTitle(t.project.title)
  return (
    <>
      <PageHeader title={t.project.title} intro={t.project.body} />
      <section className="section">
        <Container>
          <p className="muted">
            {t.project.slugLabel}: <bdi dir="ltr">{slug}</bdi>
          </p>
          <PlaceholderNotice />
          <ButtonLink to={localePath(lang, ROUTES.portfolio)} variant="ghost">
            <ArrowBackIcon />
            {t.common.backToPortfolio}
          </ButtonLink>
        </Container>
      </section>
    </>
  )
}
