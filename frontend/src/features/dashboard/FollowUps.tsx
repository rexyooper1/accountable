import { useId, useState } from 'react'
import type { Entry } from '../../api/types'
import { FollowUpCheck } from '../../components/FollowUpCheck'
import { Panel } from '../../components/Panel'
import { Empty } from '../../components/States'
import { shortDate } from '../../lib/dates'
import { withTicked } from '../../lib/followUps'
import { EntryLink } from '../../components/EntryLink'
import styles from './lists.module.css'

export function FollowUps({ followUps, today }: { followUps: Entry[]; today: string }) {
  // Forgotten when the dashboard is left, which is when ticked follow-ups should go.
  const [ticked, setTicked] = useState<ReadonlyMap<number, Entry>>(new Map())
  const remember = (entry: Entry) => setTicked((before) => new Map(before).set(entry.id, entry))

  const entries = withTicked(followUps, ticked)
  const overdue = entries.filter((entry) => entry.follow_up_date! < today)
  const comingUp = entries.filter((entry) => entry.follow_up_date! >= today)

  return (
    <Panel title="Follow-ups" summary="Overdue and due in the next 14 days">
      {entries.length === 0 && <Empty>Nothing to follow up in the next 14 days.</Empty>}
      {overdue.length > 0 && <Group title="Overdue" overdue entries={overdue} onTick={remember} />}
      {comingUp.length > 0 && <Group title="Coming up" entries={comingUp} onTick={remember} />}
    </Panel>
  )
}

interface GroupProps {
  title: string
  overdue?: boolean
  entries: Entry[]
  onTick: (entry: Entry) => void
}

function Group({ title, overdue = false, entries, onTick }: GroupProps) {
  const id = useId()
  return (
    <>
      <h3 id={id} className={overdue ? styles.overdueGroup : styles.group}>
        {title} · {entries.filter((entry) => !entry.done).length}
      </h3>
      <ul aria-labelledby={id}>
        {entries.map((entry) => (
          <li key={entry.id} className={`${styles.row} ${entry.done ? styles.done : ''}`}>
            <FollowUpCheck entry={entry} onTick={onTick} />
            <div className={styles.body}>
              <p className={styles.text} title={entry.description}>
                {entry.done ? <s>{entry.description}</s> : entry.description}
              </p>
              <p className={styles.about}>
                <EntryLink entry={entry} /> · {entry.deal_id === null ? 'contact' : 'deal'}
              </p>
            </div>
            <span className={`mono ${overdue && !entry.done ? styles.overdue : styles.due}`}>
              {overdue && !entry.done && 'Overdue · '}
              {shortDate(entry.follow_up_date!)}
            </span>
          </li>
        ))}
      </ul>
    </>
  )
}
