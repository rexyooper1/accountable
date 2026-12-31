import { expect, test } from 'vitest'
import { aContact } from '../../test/records'
import { closeDateFor, groupContacts } from './dealFields'

const TODAY = '2026-12-17'
const open = { stage: 'new', close_date: '2027-03-01', expected_close_date_before_close: null } as const
const won = { stage: 'won', close_date: '2026-11-01', expected_close_date_before_close: '2027-01-05' } as const

test('choosing Won or Lost fills in today', () => {
  expect(closeDateFor({ from: 'new', to: 'won', entered: '2027-03-01', deal: open, today: TODAY })).toBe(TODAY)
  expect(closeDateFor({ from: 'won', to: 'lost', entered: '2026-11-01', deal: won, today: TODAY })).toBe(TODAY)
})

test('moving between open stages keeps the date entered', () => {
  expect(closeDateFor({ from: 'new', to: 'proposal', entered: '2027-04-04', deal: open, today: TODAY })).toBe('2027-04-04')
})

test('reopening brings back the expected date', () => {
  expect(closeDateFor({ from: 'won', to: 'new', entered: '2026-11-01', deal: won, today: TODAY })).toBe('2027-01-05')
})

test('choosing the stage the deal already has brings its own date back', () => {
  expect(closeDateFor({ from: 'won', to: 'new', entered: TODAY, deal: open, today: TODAY })).toBe('2027-03-01')
  expect(closeDateFor({ from: 'new', to: 'won', entered: '2027-01-05', deal: won, today: TODAY })).toBe('2026-11-01')
})

test('a deal reopened with no remembered date keeps the date it has', () => {
  const created = { ...won, expected_close_date_before_close: null }
  expect(closeDateFor({ from: 'won', to: 'new', entered: '2026-11-01', deal: created, today: TODAY })).toBe('2026-11-01')
})

test('a new deal keeps a date already entered, and Won fills in a blank one', () => {
  expect(closeDateFor({ from: 'new', to: 'won', entered: '2026-12-01', deal: undefined, today: TODAY })).toBe('2026-12-01')
  expect(closeDateFor({ from: 'new', to: 'won', entered: '', deal: undefined, today: TODAY })).toBe(TODAY)
})

test('the organization’s own contacts come first', () => {
  const contacts = [
    aContact({ id: 1, name: 'Ana', organization_id: 5 }),
    aContact({ id: 2, name: 'Ben', organization_id: 7 }),
    aContact({ id: 3, name: 'Cy', organization_id: null }),
    aContact({ id: 4, name: 'Di', organization_id: 7 }),
  ]
  const { theirs, others } = groupContacts(contacts, 7)
  expect(theirs.map((contact) => contact.name)).toEqual(['Ben', 'Di'])
  expect(others.map((contact) => contact.name)).toEqual(['Ana', 'Cy'])
  expect(groupContacts(contacts, null).others).toHaveLength(4)
})
