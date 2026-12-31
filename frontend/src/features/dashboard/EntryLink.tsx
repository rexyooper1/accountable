import { Link } from 'react-router'
import type { Entry } from '../../api/types'

/** A link to the contact or deal an entry was logged on. */
export function EntryLink({ entry }: { entry: Entry }) {
  const isDeal = entry.deal_id !== null
  return (
    <Link to={isDeal ? `/deals/${entry.deal_id}` : `/contacts/${entry.contact_id}`} className="link">
      {isDeal ? entry.deal_name : entry.contact_name}
    </Link>
  )
}
