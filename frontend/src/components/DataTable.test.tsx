import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'
import { renderApp } from '../test/render'
import { DataTable, type TableColumn } from './DataTable'

interface Row {
  id: number
  name: string
  city: string | null
  size: number
}

const columns: TableColumn<Row>[] = [
  { id: 'name', header: 'Name', width: 40, value: (row) => row.name },
  { id: 'city', header: 'City', width: 30, value: (row) => row.city },
  { id: 'size', header: 'Size', width: 20, value: (row) => row.size, align: 'right' },
]
const rows: Row[] = [
  { id: 1, name: 'beech', city: 'Oslo', size: 9 },
  { id: 2, name: 'Alder', city: null, size: 100 },
  { id: 3, name: 'Cedar', city: 'Bergen', size: 20 },
]

function show(extra: Partial<Parameters<typeof DataTable<Row>>[0]> = {}) {
  const onOpen = vi.fn()
  renderApp(
    <DataTable
      label="Trees"
      columns={columns}
      rows={rows}
      onOpen={onOpen}
      actions={(row) => <button type="button">Edit {row.name}</button>}
      empty="No trees yet. Add one to get started."
      {...extra}
    />,
  )
  return { onOpen, user: userEvent.setup() }
}

const names = () =>
  screen
    .getAllByRole('row')
    .slice(1)
    .map((row) => within(row).getAllByRole('cell')[0]!.textContent)

test('search narrows the rows as you type, in any text column and any case', async () => {
  const { user } = show()
  const search = screen.getByRole('searchbox', { name: 'Search trees' })
  await user.type(search, 'BERG')
  expect(names()).toEqual(['Cedar'])
  await user.clear(search)
  await user.type(search, 'ee')
  expect(names()).toEqual(['beech'])
})

test('a search that finds nothing says so', async () => {
  const { user } = show()
  await user.type(screen.getByRole('searchbox'), 'zzz')
  expect(screen.getByText('Nothing matches "zzz".')).toBeVisible()
})

test('clicking a heading sorts ascending, then descending', async () => {
  const { user } = show()
  await user.click(screen.getByRole('button', { name: 'Name' }))
  expect(names()).toEqual(['Alder', 'beech', 'Cedar'])
  expect(screen.getByRole('columnheader', { name: 'Name' })).toHaveAttribute('aria-sort', 'ascending')
  await user.click(screen.getByRole('button', { name: 'Name' }))
  expect(names()).toEqual(['Cedar', 'beech', 'Alder'])
  expect(screen.getByRole('columnheader', { name: 'Name' })).toHaveAttribute('aria-sort', 'descending')
})

test('numbers sort as numbers', async () => {
  const { user } = show()
  await user.click(screen.getByRole('button', { name: 'Size' }))
  expect(names()).toEqual(['beech', 'Cedar', 'Alder'])
})

test('blanks come last whichever way the column is sorted', async () => {
  const { user } = show()
  await user.click(screen.getByRole('button', { name: 'City' }))
  expect(names()).toEqual(['Cedar', 'beech', 'Alder'])
  await user.click(screen.getByRole('button', { name: 'City' }))
  expect(names()).toEqual(['beech', 'Cedar', 'Alder'])
})

test('with no records it says what to do next', () => {
  show({ rows: [] })
  expect(screen.getByText('No trees yet. Add one to get started.')).toBeVisible()
})

test('clicking a row opens it, but its buttons do not', async () => {
  const { user, onOpen } = show()
  await user.click(screen.getByRole('button', { name: 'Edit Cedar' }))
  expect(onOpen).not.toHaveBeenCalled()
  await user.click(screen.getByText('Bergen'))
  expect(onOpen).toHaveBeenCalledWith(rows[2])
})
