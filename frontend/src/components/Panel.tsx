import type { ReactNode } from 'react'
import styles from './Panel.module.css'

interface PanelProps {
  title: string
  summary?: ReactNode
  /** Goes at the right of the heading, such as a link or a button. */
  aside?: ReactNode
  className?: string
  children: ReactNode
}

export function Panel({ title, summary, aside, className, children }: PanelProps) {
  return (
    <section className={[styles.panel, className].join(' ')} aria-label={title}>
      <header className={styles.head}>
        <div>
          <h2>{title}</h2>
          {summary && <p className={styles.summary}>{summary}</p>}
        </div>
        {aside}
      </header>
      {children}
    </section>
  )
}
