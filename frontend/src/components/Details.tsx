import type { ReactNode } from 'react'
import styles from './Details.module.css'

/** A record's fields, one per line. Blank ones show a dash. */
export function Details({ items }: { items: [label: string, value: ReactNode][] }) {
  return (
    <dl className={styles.details}>
      {items.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value ?? <span className="muted">–</span>}</dd>
        </div>
      ))}
    </dl>
  )
}
