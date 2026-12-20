import { Container } from './Container'

export function PageHeader({ title, intro }: { title: string; intro?: string }) {
  return (
    <section className="page-header">
      <Container>
        <h1>{title}</h1>
        {intro ? <p className="lead">{intro}</p> : null}
      </Container>
    </section>
  )
}
