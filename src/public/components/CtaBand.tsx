import { ArrowForwardIcon } from '../../shared/ui/icons'
import { ButtonLink } from '../../shared/ui/Button'
import { Container } from '../../shared/ui/Container'

interface CtaBandProps {
  title: string
  body: string
  to: string
  label: string
}

/** Closing call-to-action. Links to the Contact page only (no contact details are shown here). */
export function CtaBand({ title, body, to, label }: CtaBandProps) {
  return (
    <section className="cta-band" aria-labelledby="cta-band-title">
      <Container>
        <h2 id="cta-band-title">{title}</h2>
        <p className="lead">{body}</p>
        <ButtonLink to={to} size="lg">
          {label}
          <ArrowForwardIcon />
        </ButtonLink>
      </Container>
    </section>
  )
}
