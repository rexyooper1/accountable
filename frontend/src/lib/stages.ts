import type { ContactStatus, Deal, Entry, Stage } from '../api/types'

export const STAGES: { key: Stage; label: string; probability: number }[] = [
  { key: 'new', label: 'New', probability: 10 },
  { key: 'qualified', label: 'Qualified', probability: 25 },
  { key: 'proposal', label: 'Proposal', probability: 50 },
  { key: 'negotiation', label: 'Negotiation', probability: 75 },
  { key: 'won', label: 'Won', probability: 100 },
  { key: 'lost', label: 'Lost', probability: 0 },
]

export const STATUSES: { key: ContactStatus; label: string }[] = [
  { key: 'lead', label: 'Lead' },
  { key: 'qualified', label: 'Qualified' },
  { key: 'customer', label: 'Customer' },
]

export const isOpen = (stage: Stage) => stage !== 'won' && stage !== 'lost'
export const stageLabel = (stage: Stage) => STAGES.find(({ key }) => key === stage)!.label
export const stageOrder = (stage: Stage) => STAGES.findIndex(({ key }) => key === stage)
export const usualProbability = (stage: Stage) => STAGES.find(({ key }) => key === stage)!.probability

/** Still open after its expected close date. Due today isn't late yet. */
export function isLate(deal: Pick<Deal, 'stage' | 'close_date'>, today: string): boolean {
  return isOpen(deal.stage) && deal.close_date !== null && deal.close_date < today
}

/** Not done, and its date has passed. Due today isn't overdue yet. */
export function isOverdue(entry: Pick<Entry, 'follow_up_date' | 'done'>, today: string): boolean {
  return !entry.done && entry.follow_up_date !== null && entry.follow_up_date < today
}
