import { Link } from 'react-router'
import type { Entry } from '../api/types'
import { formatDate, formatDateTime, today } from '../lib/dates'
import { isOverdue } from '../lib/stages'
import { EntryIcon } from './EntryIcon'
import { FollowUpCheck } from './FollowUpCheck'
import { RowActions } from './RowActions'
import styles from './Timeline.module.css'

interface TimelineProps {
  /** Newest first. */
  entries: Entry[]
  /** Labels each entry logged on a deal with that deal, for a contact's timeline. */
  labelDeals: boolean
  onEdit: (entry: Entry) => void
  onDelete: (entry: Entry) => void
}

export function Timeline({ entries, labelDeals, onEdit, onDelete }: TimelineProps) {
  return (
    <ol>
      {entries.map((entry) => (
        <li key={entry.id} className={styles.entry}>
          <EntryIcon type={entry.type} />
          <div className={styles.body}>
            <p className={styles.text}>{entry.description}</p>
            <p className={styles.meta}>
              <time dateTime={entry.occurred_at} className="mono">
                {formatDateTime(entry.occurred_at)}
              </time>
              {labelDeals && entry.deal_id !== null && (
                <Link to={`/deals/${entry.deal_id}`} className="link">
                  {entry.deal_name}
                </Link>
              )}
            </p>
            {entry.follow_up_date && <FollowUp entry={entry} />}
          </div>
          {entry.type !== 'stage_change' && (
            <div className={styles.actions}>
              <RowActions
                name={`activity: ${entry.description}`}
                onEdit={() => onEdit(entry)}
                onDelete={() => onDelete(entry)}
              />
            </div>
          )}
        </li>
      ))}
    </ol>
  )
}

function FollowUp({ entry }: { entry: Entry }) {
  const date = formatDate(entry.follow_up_date!)
  return (
    <div className={styles.followUp}>
      <FollowUpCheck entry={entry} />
      <span>Follow up</span>
      {entry.done ? (
        <span className={`mono ${styles.done}`}>Done · {date}</span>
      ) : isOverdue(entry, today()) ? (
        <span className={`mono ${styles.overdue}`}>Overdue · {date}</span>
      ) : (
        <span className={`mono ${styles.due}`}>{date}</span>
      )}
    </div>
  )
}
