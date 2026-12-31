import { expect, test } from 'vitest'
import { deleteMessage } from './deleteMessage'

const none = { contacts: 0, deals: 0, activities: 0 }

test('an organization’s contacts and deals are kept', () => {
  expect(deleteMessage('organizations', { ...none, contacts: 4, deals: 2 })).toBe(
    'Its 4 contacts and 2 deals will be kept, with no organization.',
  )
  expect(deleteMessage('organizations', { ...none, contacts: 1 })).toBe(
    'Its 1 contact will be kept, with no organization.',
  )
  expect(deleteMessage('organizations', none)).toBe('It has no contacts or deals.')
})

test('a contact’s activities go and their deals are kept', () => {
  expect(deleteMessage('contacts', { ...none, activities: 3, deals: 1 })).toBe(
    'The 3 activities logged on them will be deleted. Their 1 deal will be kept, with no main contact.',
  )
  expect(deleteMessage('contacts', { ...none, deals: 2 })).toBe(
    'Their 2 deals will be kept, with no main contact.',
  )
  expect(deleteMessage('contacts', none)).toBe('They have no activities or deals.')
})

test('a deal’s activities go', () => {
  expect(deleteMessage('deals', { ...none, activities: 1 })).toBe('The 1 activity in its timeline will be deleted.')
  expect(deleteMessage('deals', none)).toBe('It has no activities.')
})
