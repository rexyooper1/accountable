import { Link } from 'react-router'
import type { Contact, Deal } from '../api/types'
import { formatDate } from '../lib/dates'
import { money } from '../lib/money'
import { LateTag, StageBadge, StatusBadge } from './Badges'
import styles from './LinkedRecords.module.css'

export function DealList({ deals }: { deals: Deal[] }) {
  return (
    <table className={styles.table}>
      <thead>
        <tr>
          <th>Name</th>
          <th>Stage</th>
          <th className={styles.right}>Value</th>
          <th className={styles.right}>Close date</th>
        </tr>
      </thead>
      <tbody>
        {deals.map((deal) => (
          <tr key={deal.id}>
            <td>
              <Link to={`/deals/${deal.id}`} className="link">
                {deal.name}
              </Link>
            </td>
            <td>
              <StageBadge stage={deal.stage} /> {deal.late && <LateTag />}
            </td>
            <td className={`mono ${styles.right}`}>{money(deal.value)}</td>
            <td className={`mono ${styles.right}`}>{deal.close_date && formatDate(deal.close_date)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

export function ContactList({ contacts }: { contacts: Contact[] }) {
  return (
    <table className={styles.table}>
      <thead>
        <tr>
          <th>Name</th>
          <th>Status</th>
          <th>Job title</th>
          <th>Email</th>
        </tr>
      </thead>
      <tbody>
        {contacts.map((contact) => (
          <tr key={contact.id}>
            <td>
              <Link to={`/contacts/${contact.id}`} className="link">
                {contact.name}
              </Link>
            </td>
            <td>
              <StatusBadge status={contact.status} />
            </td>
            <td>{contact.job_title}</td>
            <td>{contact.email}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
