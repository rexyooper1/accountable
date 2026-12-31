import type { Entry } from '../../api/types'
import { EntryIcon } from '../../components/EntryIcon'
import { Panel } from '../../components/Panel'
import { Empty } from '../../components/States'
import { formatDateTime, relativeTime } from '../../lib/dates'
import { EntryLink } from '../../components/EntryLink'
import styles from './lists.module.css'

export function RecentActivity({ entries }: { entries: Entry[] }) {
  return (
    <Panel title="Recent activity" summary="Latest 10 entries">
      {entries.length === 0 && <Empty>Nothing logged yet.</Empty>}
      <ul>
        {entries.map((entry) => (
          <li key={entry.id} className={`${styles.row} ${styles.activity}`}>
            <EntryIcon type={entry.type} />
            <div className={styles.body}>
              <p className={styles.text} title={entry.description}>
                {entry.description}
              </p>
              <p className={styles.about}>
                <EntryLink entry={entry} />
              </p>
            </div>
            <time dateTime={entry.occurred_at} title={formatDateTime(entry.occurred_at)} className={styles.when}>
              {relativeTime(entry.occurred_at)}
            </time>
          </li>
        ))}
      </ul>
    </Panel>
  )
}
