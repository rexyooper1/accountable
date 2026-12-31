import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, test } from 'vitest'
import { today } from '../../lib/dates'
import { anEntry } from '../../test/records'
import { mockApi, renderApp } from '../../test/render'
import { TimelinePanel } from './TimelinePanel'

const entries = [
  anEntry({
    id: 1,
    type: 'stage_change',
    description: 'Moved from New to Won',
    contact_id: null,
    contact_name: null,
    deal_id: 7,
    deal_name: 'New website',
  }),
  anEntry({ id: 2, description: 'Call back', follow_up_date: '2020-01-05' }),
  anEntry({ id: 3, type: 'note', description: 'Likes email' }),
]

let sent: ReturnType<typeof mockApi>
beforeEach(() => {
  sent = mockApi({
    'GET /contacts/1/timeline': entries,
    'POST /activities': anEntry(),
    'PUT /activities/3': anEntry(),
    'PATCH /activities/2/done': anEntry(),
    'DELETE /activities/3': () => new Response(null, { status: 204 }),
  })
})

async function show() {
  renderApp(<TimelinePanel kind="contacts" id={1} />)
  const items = await screen.findAllByRole('listitem')
  return { items, user: userEvent.setup() }
}

test('entries are listed in order, and a deal’s are labelled with their deal', async () => {
  const { items } = await show()
  expect(items).toHaveLength(3)
  expect(items[0]).toHaveTextContent('Moved from New to Won')
  expect(within(items[0]!).getByRole('link', { name: 'New website' })).toHaveAttribute('href', '/deals/7')
  expect(within(items[1]!).queryByRole('link')).toBeNull()
})

test('a stage change can’t be edited or deleted', async () => {
  const { items } = await show()
  expect(within(items[0]!).queryByRole('button')).toBeNull()
  expect(within(items[2]!).getAllByRole('button')).toHaveLength(2)
})

test('an overdue follow-up says so, and can be ticked done', async () => {
  const { items, user } = await show()
  expect(items[1]).toHaveTextContent('Overdue · 5 Jan 2020')
  await user.click(within(items[1]!).getByRole('checkbox', { name: 'Mark done: Call back' }))
  await waitFor(() => expect(sent).toEqual([{ request: 'PATCH /activities/2/done', body: { done: true } }]))
})

test('logging an activity needs a description, and starts at now', async () => {
  const { user } = await show()
  await user.click(screen.getByRole('button', { name: 'Log activity' }))
  const form = within(screen.getByRole('dialog'))
  expect(form.getByLabelText<HTMLInputElement>('Date and time').value).toContain(today())

  await user.click(form.getByRole('button', { name: 'Log activity' }))
  await waitFor(() => expect(form.getByLabelText('Description')).toHaveAccessibleDescription('Enter a description'))
  expect(sent).toEqual([])

  await user.selectOptions(form.getByLabelText('Type'), 'Email')
  await user.type(form.getByLabelText('Description'), 'Sent the quote')
  await user.click(form.getByRole('button', { name: 'Log activity' }))
  await waitFor(() => expect(sent).toHaveLength(1))
  expect(sent[0]).toMatchObject({
    request: 'POST /activities',
    body: { type: 'email', description: 'Sent the quote', contact_id: 1, follow_up_date: null },
  })
})

test('an activity can be edited', async () => {
  const { user } = await show()
  await user.click(screen.getByRole('button', { name: 'Edit activity: Likes email' }))
  const form = within(screen.getByRole('dialog'))
  expect(form.getByLabelText('Date and time')).toHaveValue('2026-12-15T14:30')
  await user.type(form.getByLabelText('Description'), ' a lot')
  await user.click(form.getByRole('button', { name: 'Save' }))
  await waitFor(() => expect(sent).toHaveLength(1))
  expect(sent[0]).toMatchObject({ request: 'PUT /activities/3', body: { description: 'Likes email a lot' } })
})

test('deleting an activity asks first', async () => {
  const { user } = await show()
  await user.click(screen.getByRole('button', { name: 'Delete activity: Likes email' }))
  const dialog = within(screen.getByRole('alertdialog'))
  expect(dialog.getByRole('heading')).toHaveTextContent('Delete this activity?')
  expect(sent).toEqual([])
  await user.click(dialog.getByRole('button', { name: 'Delete' }))
  await waitFor(() => expect(sent).toEqual([{ request: 'DELETE /activities/3', body: undefined }]))
})
