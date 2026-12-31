import type { ContactStatus, Stage } from '../api/types'
import { stageLabel, STATUSES } from '../lib/stages'
import styles from './Badges.module.css'

export function StageBadge({ stage }: { stage: Stage }) {
  return (
    <span className={styles.badge} data-stage={stage}>
      <i className={styles.dot} />
      {stageLabel(stage)}
    </span>
  )
}

export function StatusBadge({ status }: { status: ContactStatus }) {
  return (
    <span className={styles.badge} data-status={status}>
      <i className={styles.dot} />
      {STATUSES.find(({ key }) => key === status)!.label}
    </span>
  )
}

export const LateTag = () => <span className={styles.late}>Late</span>
