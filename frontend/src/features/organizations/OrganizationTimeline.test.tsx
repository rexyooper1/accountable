import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test } from 'vitest'
import type { Entry } from '../../api/types'
import { anEntry } from '../../test/records'
import { mockApi, renderApp } from '../../test/render'
import { OrganizationTimeline } from './OrganizationTimeline'

const onDeal = { contact_id: null, contact_name: null, deal_id: 7, deal_name: 'New website' }
const onContact = { contact_id: 4, contact_name: 'Ana Sousa', deal_id: null, deal_name: null }

function show(entries: Entry[]) {
  const sent = mockApi({
    'GET /organizations/1/timeline': entries,
    'PATCH /activities/3/done': anEntry(),
  })
  renderApp(<OrganizationTimeline id={1} />)
  return sent
}

test('every entry links to the contact or deal it was logged on', async () => {
  show([anEntry({ id: 2, ...onDeal }), anEntry({ id: 3, ...onContact })])
  const [first, second] = await screen.findAllByRole('listitem')
  expect(within(first!).getByRole('link', { name: 'New website' })).toHaveAttribute('href', '/deals/7')
  expect(within(second!).getByRole('link', { name: 'Ana Sousa' })).toHaveAttribute('href', '/contacts/4')
})

test('follow-ups can be ticked here, but activities are logged and changed elsewhere', async () => {
  const sent = show([anEntry({ id: 3, description: 'Call back', follow_up_date: '2020-01-05', ...onContact })])
  await userEvent.click(await screen.findByRole('checkbox', { name: 'Mark done: Call back' }))
  await waitFor(() => expect(sent).toEqual([{ request: 'PATCH /activities/3/done', body: { done: true } }]))
  expect(screen.queryByRole('button')).toBeNull()
})

test('an empty timeline says where its entries come from', async () => {
  show([])
  expect(await screen.findByText(/Activities logged on its contacts and deals show here/)).toBeVisible()
})
