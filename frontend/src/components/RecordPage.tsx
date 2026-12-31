import { ArrowLeft, Pencil, Trash2 } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { Button } from './Button'
import { PageHeader } from './PageHeader'
import styles from './RecordPage.module.css'

interface RecordPageProps {
  title: string
  summary?: ReactNode
  /** The list this record belongs to. */
  list: { to: string; label: string }
  onEdit: () => void
  onDelete: () => void
  details: ReactNode
  /** The linked records and the timeline. */
  children: ReactNode
}

export function RecordPage({ title, summary, list, onEdit, onDelete, details, children }: RecordPageProps) {
  return (
    <>
      <PageHeader title={title} summary={summary} back={<BackLink {...list} />}>
        <Button variant="secondary" icon={Trash2} onClick={onDelete}>
          Delete
        </Button>
        <Button icon={Pencil} onClick={onEdit}>
          Edit
        </Button>
      </PageHeader>
      <div className={styles.columns}>
        {details}
        <div className={styles.linked}>{children}</div>
      </div>
    </>
  )
}

export function BackLink({ to, label }: { to: string; label: string }) {
  return (
    <Link to={to} className={`link ${styles.back}`}>
      <ArrowLeft size={14} aria-hidden />
      {label}
    </Link>
  )
}
