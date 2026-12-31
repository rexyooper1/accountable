import { expect, test } from 'vitest'
import type { Deal, Stage } from '../api/types'
import { aDeal } from '../test/records'
import { applyMove, column, openTotals, totals } from './board'

const TODAY = '2026-12-17'

// New holds A, B, C (ids 1 to 3) and Proposal holds X, Y (ids 4 and 5).
const board: Deal[] = [
  aDeal({ id: 1, name: 'A', position: 0, value: 100 }),
  aDeal({ id: 2, name: 'B', position: 1, value: 200 }),
  aDeal({ id: 3, name: 'C', position: 2, value: 300 }),
  aDeal({ id: 4, name: 'X', position: 0, stage: 'proposal', probability: 50 }),
  aDeal({ id: 5, name: 'Y', position: 1, stage: 'proposal', probability: 50 }),
]

const names = (deals: Deal[], stage: Stage) =>
  column(deals, stage)
    .map((deal) => deal.name)
    .join('')
const move = (id: number, stage: Stage, index: number, deals = board) => applyMove(deals, { id, stage, index }, TODAY)
const find = (deals: Deal[], id: number) => deals.find((deal) => deal.id === id)!

test.each([
  [1, 2, 'BCA'],
  [1, 1, 'BAC'],
  [3, 0, 'CAB'],
  [2, 1, 'ABC'],
])('moving card %i to place %i in its own column gives %s', (id, index, expected) => {
  expect(names(move(id, 'new', index), 'new')).toBe(expected)
})

test.each([
  [0, 'BXY'],
  [1, 'XBY'],
  [2, 'XYB'],
  [99, 'XYB'],
])('a card dropped at place %i in another column gives %s', (index, expected) => {
  const after = move(2, 'proposal', index)
  expect(names(after, 'proposal')).toBe(expected)
  expect(names(after, 'new')).toBe('AC')
  expect(column(after, 'new').map((deal) => deal.position)).toEqual([0, 1])
})

test('a card can go into an empty column', () => {
  expect(names(move(2, 'lost', 0), 'lost')).toBe('B')
})

test('a move leaves the original deals untouched', () => {
  const before = structuredClone(board)
  move(2, 'won', 0)
  expect(board).toEqual(before)
})

test('making the same move twice changes nothing more', () => {
  const once = move(2, 'proposal', 1)
  expect(move(2, 'proposal', 1, once)).toEqual(once)
})

test('a moved deal takes its new stage’s probability, and keeps its own within a column', () => {
  const custom = board.map((deal) => (deal.id === 1 ? { ...deal, probability: 33 } : deal))
  expect(find(move(1, 'new', 2, custom), 1).probability).toBe(33)
  const moved = find(move(1, 'negotiation', 0, custom), 1)
  expect(moved.probability).toBe(75)
  expect(moved.expected_revenue).toBe(75)
})

test('closing and reopening a deal sets and restores its close date', () => {
  const won = move(1, 'won', 0)
  expect(find(won, 1)).toMatchObject({ close_date: TODAY, reopened_close_date: '2027-03-01' })
  const lost = applyMove(won, { id: 1, stage: 'lost', index: 0 }, '2026-12-20')
  expect(find(lost, 1)).toMatchObject({
    close_date: '2026-12-20',
    reopened_close_date: '2027-03-01',
  })
  const reopened = move(1, 'new', 0, lost)
  expect(find(reopened, 1)).toMatchObject({ close_date: '2027-03-01', reopened_close_date: null })
})

test('a deal with no close date has none again once it is reopened', () => {
  const won = applyMove([aDeal({ close_date: null })], { id: 1, stage: 'won', index: 0 }, TODAY)
  expect(find(won, 1).close_date).toBe(TODAY)
  expect(find(move(1, 'new', 0, won), 1).close_date).toBeNull()
})

test('a late deal stops being late once it is won', () => {
  const late = [aDeal({ close_date: '2026-12-01', late: true })]
  expect(applyMove(late, { id: 1, stage: 'won', index: 0 }, TODAY)[0]!.late).toBe(false)
})

test('totals add up in cents, without stray fractions', () => {
  const deals = [aDeal({ value: 0.1 }), aDeal({ value: 0.2 }), aDeal({ value: 10.1, probability: 25 })]
  expect(totals(deals)).toEqual({ count: 3, value: 10.4, expected: 2.56 })
  expect(totals([])).toEqual({ count: 0, value: 0, expected: 0 })
})

test('open totals leave out won and lost deals', () => {
  expect(openTotals(board)).toEqual({ count: 5, value: 2600, expected: 1060 })
  expect(openTotals(move(2, 'won', 0))).toEqual({ count: 4, value: 2400, expected: 1040 })
  expect(openTotals(move(2, 'lost', 0)).count).toBe(4)
})

test('a move that names a deal which is gone does nothing', () => {
  expect(move(99, 'won', 0)).toEqual(board)
})
