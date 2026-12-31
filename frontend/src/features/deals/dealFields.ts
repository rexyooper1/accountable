import type { Contact, Deal, Stage } from '../../api/types'
import { isOpen } from '../../lib/stages'

interface StageChoice {
  from: Stage
  to: Stage
  /** What's in the close date field now. */
  entered: string
  /** The deal being edited, or undefined for a new one. */
  deal: Pick<Deal, 'stage' | 'close_date' | 'reopened_close_date'> | undefined
  today: string
}

/** What to put in the close date field when another stage is chosen in the form. */
export function closeDateFor({ from, to, entered, deal, today }: StageChoice): string {
  if (isOpen(from) && isOpen(to)) return entered
  if (!deal) {
    if (!isOpen(to)) return entered || today
    // Today was filled in for Won or Lost. It would make an open deal late tomorrow.
    return entered === today ? '' : entered
  }
  if (to === deal.stage) return deal.close_date ?? ''
  if (!isOpen(to)) return today
  return (isOpen(deal.stage) ? deal.close_date : deal.reopened_close_date) ?? ''
}

/** Contacts for the main contact picker: the organization's own first, then everyone else. */
export function groupContacts(contacts: Contact[], organizationId: number | null) {
  const isTheirs = (contact: Contact) => organizationId !== null && contact.organization_id === organizationId
  return {
    theirs: contacts.filter(isTheirs),
    others: contacts.filter((contact) => !isTheirs(contact)),
  }
}
