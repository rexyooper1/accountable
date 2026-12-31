import type { Deal } from '../../api/types'
import { LateTag } from '../../components/Badges'
import { formatDate, shortDate } from '../../lib/dates'
import { money } from '../../lib/money'
import { isOpen } from '../../lib/stages'
import styles from './DealCard.module.css'

/** What a deal's card says: everything for an open deal, only the essentials for a closed one. */
export function DealCard({ deal }: { deal: Deal }) {
  if (!isOpen(deal.stage)) {
    return (
      <div className={styles.compact}>
        <b title={deal.name}>{deal.name}</b>
        <div>
          <span>{deal.close_date && shortDate(deal.close_date)}</span>
          <span className="mono">{money(deal.value)}</span>
        </div>
      </div>
    )
  }
  return (
    <div className={styles.card}>
      <div className={styles.top}>
        <b>{deal.name}</b>
        {deal.late && <LateTag />}
      </div>
      <p>{deal.organization_name ?? 'No organization'}</p>
      <dl>
        <div>
          <dt>Value</dt>
          <dd className={`mono ${styles.value}`}>{money(deal.value)}</dd>
        </div>
        <div>
          <dt>Probability</dt>
          <dd className="mono">{deal.probability}%</dd>
        </div>
        <div>
          <dt>Close</dt>
          <dd className={`mono ${deal.late ? styles.late : ''}`}>
            {deal.close_date ? formatDate(deal.close_date) : '–'}
          </dd>
        </div>
        <div>
          <dt>Contact</dt>
          <dd>{deal.contact_name ?? '–'}</dd>
        </div>
      </dl>
    </div>
  )
}
