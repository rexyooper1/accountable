// The records as the backend sends them. See backend/app/schemas.py.

export type Stage = 'new' | 'qualified' | 'proposal' | 'negotiation' | 'won' | 'lost'
export type ContactStatus = 'lead' | 'qualified' | 'customer'
export type ActivityType = 'note' | 'call' | 'email'

export interface Organization {
  id: number
  name: string
  website: string | null
  industry: string | null
  notes: string | null
  contact_count: number
  open_deal_count: number
  open_value: number
}

export interface Contact {
  id: number
  name: string
  email: string | null
  phone: string | null
  job_title: string | null
  status: ContactStatus
  organization_id: number | null
  organization_name: string | null
}

export interface Deal {
  id: number
  name: string
  stage: Stage
  value: number
  probability: number
  expected_revenue: number
  close_date: string | null
  /** What the close date would become if a won or lost deal were reopened. */
  reopened_close_date: string | null
  late: boolean
  position: number
  organization_id: number | null
  organization_name: string | null
  contact_id: number | null
  contact_name: string | null
}

export type OrganizationPage = Organization & { contacts: Contact[]; deals: Deal[] }
export type ContactPage = Contact & { deals: Deal[] }

/** One entry in a timeline, with the contact or deal it was logged on. */
export interface Entry {
  id: number
  type: ActivityType | 'stage_change'
  description: string
  occurred_at: string
  follow_up_date: string | null
  done: boolean
  contact_id: number | null
  contact_name: string | null
  deal_id: number | null
  deal_name: string | null
}

export interface DeleteImpact {
  contacts: number
  deals: number
  activities: number
}

export interface Dashboard {
  today: string
  summary: {
    won_this_month: number
    won_last_month: number
    open_count: number
    open_value: number
    expected_revenue: number
    win_rate: number | null
    overdue_follow_ups: number
  }
  months: { month: string; revenue: number; won: number; lost: number }[]
  stages: { stage: Stage; count: number; value: number; expected_revenue: number }[]
  funnel: { stage: Stage; count: number; value: number }[]
  recent_activity: Entry[]
  follow_ups: Entry[]
}

// What the forms send.

export type OrganizationInput = Pick<Organization, 'name' | 'website' | 'industry' | 'notes'>
export type ContactInput = Pick<Contact, 'name' | 'email' | 'phone' | 'job_title' | 'status' | 'organization_id'>
export type DealInput = Pick<Deal, 'name' | 'stage' | 'value' | 'contact_id' | 'close_date'> & {
  organization_id: number
  probability: number | null
}
export type ActivityInput = Pick<Entry, 'description' | 'occurred_at' | 'follow_up_date'> & { type: ActivityType }

/** The contact or deal an activity is logged on. */
export type ActivityTarget = { contact_id: number } | { deal_id: number }
