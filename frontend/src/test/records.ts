import type { Contact, Deal, Entry, Organization } from '../api/types'

// Complete records for tests, so that each test only states what matters to it.

export function aDeal(fields: Partial<Deal> = {}): Deal {
  return {
    id: 1,
    name: 'New website',
    stage: 'new',
    value: 1000,
    probability: 10,
    expected_revenue: 100,
    close_date: '2027-03-01',
    expected_close_date_before_close: null,
    late: false,
    position: 0,
    organization_id: 1,
    organization_name: 'Kestrel',
    contact_id: null,
    contact_name: null,
    ...fields,
  }
}

export function aContact(fields: Partial<Contact> = {}): Contact {
  return {
    id: 1,
    name: 'Ana Sousa',
    email: null,
    phone: null,
    job_title: null,
    status: 'lead',
    organization_id: null,
    organization_name: null,
    ...fields,
  }
}

export function anOrganization(fields: Partial<Organization> = {}): Organization {
  return {
    id: 1,
    name: 'Kestrel',
    website: null,
    industry: null,
    notes: null,
    contact_count: 0,
    open_deal_count: 0,
    open_value: 0,
    ...fields,
  }
}

export function anEntry(fields: Partial<Entry> = {}): Entry {
  return {
    id: 1,
    type: 'call',
    description: 'Asked about pricing',
    occurred_at: '2026-12-15T14:30:00',
    follow_up_date: null,
    done: false,
    contact_id: 1,
    contact_name: 'Ana Sousa',
    deal_id: null,
    deal_name: null,
    ...fields,
  }
}
