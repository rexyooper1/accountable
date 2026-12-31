import { act, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { Board } from '../features/pipeline/Board'
import { aDeal } from '../test/records'
import { renderApp } from '../test/render'
import { DataTable } from './DataTable'

// jsdom has no layout, so the tests say when the end of a list has been scrolled near.
let nearTheEnd: () => void
beforeEach(() => {
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
        nearTheEnd = () => act(() => callback([{ isIntersecting: true }]))
      }
      observe() {}
      disconnect() {}
    },
  )
})
afterEach(() => void vi.unstubAllGlobals())

const numbers = Array.from({ length: 1000 }, (_, index) => index + 1)
const rowCount = () => screen.getAllByRole('row').length - 1

test('a long table draws its first rows, and more as its end comes near', async () => {
  renderApp(
    <DataTable
      label="Things"
      columns={[{ id: 'name', header: 'Name', width: 80, value: (row: { id: number }) => `Thing ${row.id}` }]}
      rows={numbers.map((id) => ({ id }))}
      onOpen={() => {}}
      actions={() => null}
      empty="Nothing"
    />,
  )
  const first = rowCount()
  expect(first).toBeLessThan(100)
  nearTheEnd()
  expect(rowCount()).toBe(first * 2)

  // The search still looks in every row, and starts from the top again.
  await userEvent.type(screen.getByRole('searchbox'), 'thing 1000')
  expect(screen.getByText('Thing 1000')).toBeVisible()
  await userEvent.clear(screen.getByRole('searchbox'))
  expect(rowCount()).toBe(first)
})

test('a long column on the board does the same, with totals for all of its deals', () => {
  const deals = numbers.map((id) => aDeal({ id, name: `Deal ${id}`, stage: 'new', position: id - 1, value: 1 }))
  const { container } = renderApp(<Board deals={deals} onMove={() => {}} onAdd={() => {}} />)
  const cards = () => container.querySelectorAll('[data-deal]').length
  const first = cards()
  expect(first).toBeLessThan(100)
  expect(screen.getByRole('region', { name: 'New' })).toHaveTextContent('$1,000')
  nearTheEnd()
  expect(cards()).toBe(first * 2)
})
