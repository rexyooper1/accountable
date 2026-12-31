import type { RecordKind } from '../api/hooks'
import type { DeleteImpact } from '../api/types'
import { plural } from './text'

/** What deleting a record will do to the records linked to it, with counts. */
export function deleteMessage(kind: RecordKind, impact: DeleteImpact): string {
  const contacts = impact.contacts > 0 && plural(impact.contacts, 'contact')
  const deals = impact.deals > 0 && plural(impact.deals, 'deal')
  const activities = impact.activities > 0 && plural(impact.activities, 'activity', 'activities')

  if (kind === 'organizations') {
    const kept = [contacts, deals].filter(Boolean).join(' and ')
    return kept ? `Its ${kept} will be kept, with no organization.` : 'It has no contacts or deals.'
  }
  if (kind === 'contacts') {
    const sentences = [
      activities && `The ${activities} logged on them will be deleted.`,
      deals && `Their ${deals} will be kept, with no main contact.`,
    ].filter(Boolean)
    return sentences.join(' ') || 'They have no activities or deals.'
  }
  return activities ? `The ${activities} in its timeline will be deleted.` : 'It has no activities.'
}
