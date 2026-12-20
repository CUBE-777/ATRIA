import { useI18n } from '../../i18n/I18nContext'
import { localePath } from '../../i18n/paths'
import { usePageTitle } from '../../shared/hooks/usePageTitle'
import { ButtonLink } from '../../shared/ui/Button'
import { Container } from '../../shared/ui/Container'
import { PageHeader } from '../../shared/ui/PageHeader'

export function NotFoundPage() {
  const { lang, t } = useI18n()
  usePageTitle(t.notFound.title)
  return (
    <>
      <PageHeader title={t.notFound.title} intro={t.notFound.body} />
      <section className="section">
        <Container>
          <ButtonLink to={localePath(lang)}>{t.notFound.home}</ButtonLink>
        </Container>
      </section>
    </>
  )
}
