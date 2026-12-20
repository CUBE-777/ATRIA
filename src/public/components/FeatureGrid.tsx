interface FeatureItem {
  id: string
  title: string
  body: string
}

/** Short title + text blocks; `numbered` renders an ordered list with visible step numbers. */
export function FeatureGrid({ items, numbered = false }: { items: FeatureItem[]; numbered?: boolean }) {
  const Tag = numbered ? 'ol' : 'ul'
  return (
    <Tag className={numbered ? 'tile-grid tile-grid--steps' : 'tile-grid'}>
      {items.map((item) => (
        <li key={item.id} className="tile">
          <h3>{item.title}</h3>
          <p className="muted">{item.body}</p>
        </li>
      ))}
    </Tag>
  )
}
