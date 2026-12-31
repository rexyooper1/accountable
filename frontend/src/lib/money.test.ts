import { expect, test } from 'vitest'
import { compactMoney, money } from './money'

test('shows whole dollars without cents', () => {
  expect(money(12500)).toBe('$12,500')
  expect(money(0)).toBe('$0')
})

test('shows cents only when there are some', () => {
  expect(money(1234.5)).toBe('$1,234.50')
  expect(money(0.07)).toBe('$0.07')
})

test('shortens large amounts for chart labels', () => {
  expect(compactMoney(0)).toBe('$0')
  expect(compactMoney(950)).toBe('$950')
  expect(compactMoney(120_400)).toBe('$120K')
  expect(compactMoney(1_544_350)).toBe('$1.54M')
  expect(compactMoney(2_000_000)).toBe('$2M')
})
