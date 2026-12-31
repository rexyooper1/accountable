import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test } from 'vitest'
import { anEntry } from '../../test/records'
import { mockApi, renderApp } from '../../test/render'
import { changeOnLastMonth } from './change'
import { FollowUps } from './FollowUps'
import { Funnel } from './Funnel'
import { RecentActivity } from './RecentActivity'

const TODAY = '2026-12-17'
const overdue = anEntry({ id: 1, description: 'Call Ruth', follow_up_date: '2026-12-09' })
const dueToday = anEntry({
  id: 2,
  description: 'Book a demo',
  follow_up_date: TODAY,
  contact_id: null,
  contact_name: null,
  deal_id: 7,
  deal_name: 'ERP integration',
})

test('follow-ups are split into overdue and coming up, each linking to its contact or deal', () => {
  renderApp(<FollowUps followUps={[overdue, dueToday]} today={TODAY} />)
  const late = within(screen.getByRole('list', { name: 'Overdue · 1' }))
  expect(late.getByText('Call Ruth')).toBeVisible()
  expect(late.getByText('Overdue · 9 Dec')).toBeVisible()
  expect(late.getByRole('link', { name: 'Ana Sousa' })).toHaveAttribute('href', '/contacts/1')
  const soon = within(screen.getByRole('list', { name: 'Coming up · 1' }))
  expect(soon.getByRole('link', { name: 'ERP integration' })).toHaveAttribute('href', '/deals/7')
})

test('a ticked follow-up stays, struck through, and can be undone', async () => {
  const user = userEvent.setup()
  const sent = mockApi({ 'PATCH /activities/1/done': (body: object) => ({ ...overdue, ...body }) })
  renderApp(<FollowUps followUps={[overdue, dueToday]} today={TODAY} />)

  await user.click(screen.getByRole('checkbox', { name: 'Mark done: Call Ruth' }))
  await waitFor(() => expect(sent).toEqual([{ request: 'PATCH /activities/1/done', body: { done: true } }]))
  expect(screen.getByText('Call Ruth').tagName).toBe('S')
  expect(screen.getByRole('list', { name: 'Overdue · 0' })).toBeVisible()

  const tick = screen.getByRole('checkbox', { name: 'Mark done: Call Ruth' })
  await waitFor(() => expect(tick).toBeEnabled())
  expect(tick).toBeChecked()
  await user.click(tick)
  await waitFor(() => expect(sent).toHaveLength(2))
  expect(sent[1]!.body).toEqual({ done: false })
  expect(screen.getByText('Call Ruth').tagName).not.toBe('S')
})

test('a tick that can’t be saved goes back, with a message', async () => {
  mockApi({ 'PATCH /activities/1/done': () => Promise.reject(new TypeError('Failed to fetch')) })
  renderApp(<FollowUps followUps={[overdue]} today={TODAY} />)
  await userEvent.click(screen.getByRole('checkbox'))
  expect(await screen.findByText(/isn't responding/)).toBeVisible()
  expect(screen.getByRole('checkbox')).not.toBeChecked()
  expect(screen.getByText('Call Ruth').tagName).not.toBe('S')
})

test('with nothing to follow up it says so', () => {
  renderApp(<FollowUps followUps={[]} today={TODAY} />)
  expect(screen.getByText('Nothing to follow up in the next 14 days.')).toBeVisible()
})

test('the funnel shows each stage’s value and its share of New', () => {
  renderApp(
    <Funnel
      steps={[
        { stage: 'new', count: 4, value: 2_000_000 },
        { stage: 'qualified', count: 3, value: 1_500_000 },
        { stage: 'won', count: 1, value: 500_000 },
      ]}
    />,
  )
  expect(screen.getAllByRole('listitem').map((step) => step.textContent)).toEqual([
    'New$2M100%',
    'Qualified$1.5M75%',
    'Won$500K25%',
  ])
})

test('recent activity links to the contact or deal', () => {
  renderApp(<RecentActivity entries={[dueToday]} />)
  expect(screen.getByRole('link', { name: 'ERP integration' })).toHaveAttribute('href', '/deals/7')
})

test.each([
  [45_700, 64_800, '-29% on November ($64,800)'],
  [90_000, 60_000, '+50% on November ($60,000)'],
  [60_000, 60_000, 'The same as November'],
  [60_000, 0, 'Nothing was won in November'],
])('%i this month after %i last month reads as "%s"', (now, before, expected) => {
  expect(changeOnLastMonth(now, before, '2026-11')).toBe(expected)
})
