import { expect, test } from 'vitest'
import { anEntry } from '../test/records'
import { withTicked } from './followUps'

const early = anEntry({ id: 1, follow_up_date: '2026-12-10' })
const late = anEntry({ id: 2, follow_up_date: '2026-12-20' })

test('a ticked follow-up stays in its place, done, after the server stops sending it', () => {
  const ticked = new Map([[1, { ...early, done: true }]])
  expect(withTicked([late], ticked)).toEqual([{ ...early, done: true }, late])
})

test('a ticked follow-up the server still sends is shown once', () => {
  const ticked = new Map([[1, { ...early, done: true }]])
  expect(withTicked([early, late], ticked)).toEqual([{ ...early, done: true }, late])
})

test('undoing a tick shows it as not done', () => {
  const ticked = new Map([[1, { ...early, done: false }]])
  expect(withTicked([late], ticked)[0]).toEqual(early)
})
