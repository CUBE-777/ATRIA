export function CardList({ items }: { items: string[] }) {
  return (
    <ul className="card-grid">
      {items.map((item) => (
        <li key={item} className="card">
          {item}
        </li>
      ))}
    </ul>
  )
}
