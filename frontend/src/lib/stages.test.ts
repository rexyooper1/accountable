import { expect, test } from 'vitest'
import { isLate, isOverdue, STAGES } from './stages'

const TODAY = '2026-12-17'

test('the six stages are in order with their usual probabilities', () => {
  expect(STAGES.map(({ key, probability }) => [key, probability])).toEqual([
    ['new', 10],
    ['qualified', 25],
    ['proposal', 50],
    ['negotiation', 75],
    ['won', 100],
    ['lost', 0],
  ])
})

test('an open deal is late only once its close date has passed', () => {
  expect(isLate({ stage: 'new', close_date: '2026-12-16' }, TODAY)).toBe(true)
  expect(isLate({ stage: 'negotiation', close_date: TODAY }, TODAY)).toBe(false)
  expect(isLate({ stage: 'new', close_date: '2026-12-18' }, TODAY)).toBe(false)
  expect(isLate({ stage: 'new', close_date: null }, TODAY)).toBe(false)
})

test('won and lost deals are never late', () => {
  expect(isLate({ stage: 'won', close_date: '2026-01-01' }, TODAY)).toBe(false)
  expect(isLate({ stage: 'lost', close_date: '2026-01-01' }, TODAY)).toBe(false)
})

test('a follow-up is overdue once its date has passed, unless it is done', () => {
  expect(isOverdue({ follow_up_date: '2026-12-16', done: false }, TODAY)).toBe(true)
  expect(isOverdue({ follow_up_date: TODAY, done: false }, TODAY)).toBe(false)
  expect(isOverdue({ follow_up_date: '2026-12-16', done: true }, TODAY)).toBe(false)
  expect(isOverdue({ follow_up_date: null, done: false }, TODAY)).toBe(false)
})
