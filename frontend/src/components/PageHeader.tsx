import type { ReactNode } from 'react'
import styles from './PageHeader.module.css'

interface PageHeaderProps {
  title: string
  summary?: ReactNode
  /** Goes above the title, such as a link back to the list. */
  back?: ReactNode
  children?: ReactNode
}

export function PageHeader({ title, summary, back, children }: PageHeaderProps) {
  return (
    <header className={styles.header}>
      <title>{`${title} · Accountable`}</title>
      <div>
        {back && <div className={styles.back}>{back}</div>}
        <h1>{title}</h1>
        <div className={styles.summary}>{summary}</div>
      </div>
      <div className={styles.actions}>{children}</div>
    </header>
  )
}
