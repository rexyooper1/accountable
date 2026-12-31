import { expect, test } from 'vitest'
import { optionalDate, requiredDateTime } from './fields'

const MESSAGE = 'Enter the year in full, such as 2027'

test('a year typed with two digits is refused', () => {
  for (const [rule, end] of [[optionalDate, ''], [requiredDateTime, 'T09:00']] as const) {
    expect(rule.safeParse(`0027-03-15${end}`).error?.issues[0]!.message).toBe(MESSAGE)
    expect(rule.parse(`2027-03-15${end}`)).toBe(`2027-03-15${end}`)
  }
})

test('a blank date is nothing, but a blank date and time is asked for', () => {
  expect(optionalDate.parse('')).toBeNull()
  expect(requiredDateTime.safeParse('').error?.issues[0]!.message).toBe('Enter a date and time')
})
