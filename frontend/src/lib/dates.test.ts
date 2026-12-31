import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { formatDate, formatDateTime, formatLongDate, monthName, relativeTime, shortDate, today } from './dates'

beforeEach(() => vi.useFakeTimers({ now: new Date(2026, 11, 17, 14, 30) }))
afterEach(() => vi.useRealTimers())

test('today is the local date, even just before midnight', () => {
  vi.setSystemTime(new Date(2026, 11, 17, 23, 59))
  expect(today()).toBe('2026-12-17')
  vi.setSystemTime(new Date(2026, 11, 18, 0, 1))
  expect(today()).toBe('2026-12-18')
})

test('formats plain dates without shifting the day', () => {
  expect(formatDate('2026-12-15')).toBe('15 Dec 2026')
  expect(formatDate('2027-01-01')).toBe('1 Jan 2027')
  expect(shortDate('2026-12-05')).toBe('5 Dec')
  expect(formatLongDate('2026-12-17')).toBe('Thursday, 17 Dec 2026')
  expect(monthName('2026-03')).toBe('Mar')
})

test('formats times, with the year only when it is another year', () => {
  expect(formatDateTime('2026-12-15T14:30:00')).toBe('15 Dec, 14:30')
  expect(formatDateTime('2025-12-15T09:05:00')).toBe('15 Dec 2025, 09:05')
})

test.each([
  ['2026-12-17T14:29:40', 'Just now'],
  ['2026-12-17T14:29:00', '1 minute ago'],
  ['2026-12-17T13:45:00', '45 minutes ago'],
  ['2026-12-17T12:10:00', '2 hours ago'],
  ['2026-12-16T23:50:00', 'Yesterday'],
  ['2026-12-09T09:00:00', '8 days ago'],
  ['2026-10-02T09:00:00', '2 Oct 2026'],
  ['2026-12-20T09:00:00', '20 Dec 2026'],
])('says how long ago %s was', (when, expected) => {
  expect(relativeTime(when)).toBe(expected)
})
