import type { Contact, Deal, Stage } from '../../api/types'
import { isOpen } from '../../lib/stages'

interface StageChoice {
  from: Stage
  to: Stage
  /** What's in the close date field now. */
  entered: string
  /** The deal being edited, or undefined for a new one. */
  deal: Pick<Deal, 'stage' | 'close_date' | 'expected_close_date_before_close'> | undefined
  today: string
}

/** What to put in the close date field when another stage is chosen in the form. */
export function closeDateFor({ from, to, entered, deal, today }: StageChoice): string {
  if (isOpen(from) && isOpen(to)) return entered
  if (!deal) return isOpen(to) ? entered : entered || today
  if (to === deal.stage) return deal.close_date ?? ''
  if (!isOpen(to)) return today
  return (isOpen(deal.stage) ? deal.close_date : deal.expected_close_date_before_close) ?? entered
}

/** Contacts for the main contact picker: the organization's own first, then everyone else. */
export function groupContacts(contacts: Contact[], organizationId: number | null) {
  const isTheirs = (contact: Contact) => organizationId !== null && contact.organization_id === organizationId
  return {
    theirs: contacts.filter(isTheirs),
    others: contacts.filter((contact) => !isTheirs(contact)),
  }
}
