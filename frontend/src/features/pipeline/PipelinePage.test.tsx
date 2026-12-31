import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test } from 'vitest'
import type { Deal } from '../../api/types'
import { applyMove } from '../../lib/board'
import { today } from '../../lib/dates'
import { aDeal, anOrganization } from '../../test/records'
import { mockApi, renderApp } from '../../test/render'
import { PipelinePage } from './PipelinePage'
import { useMoves } from './useMoves'

const deals = [
  aDeal({ id: 1, name: 'Alpha', value: 1000, position: 0, late: true, close_date: '2020-01-01', contact_name: 'Ana' }),
  aDeal({ id: 2, name: 'Beta', value: 500, position: 1 }),
  aDeal({ id: 3, name: 'Gamma', stage: 'won', probability: 100, value: 9000 }),
]

const region = (name: string) => within(screen.getByRole('region', { name }))

test('the board has six columns with their own totals, and open totals without Won and Lost', async () => {
  mockApi({ 'GET /deals': deals })
  renderApp(<PipelinePage />)
  await screen.findByText('Alpha')

  const columns = screen.getAllByRole('region').map((column) => column.getAttribute('aria-label'))
  expect(columns).toEqual(['Open pipeline', 'New', 'Qualified', 'Proposal', 'Negotiation', 'Won', 'Lost', expect.stringContaining('Notifications')])
  expect(region('Open pipeline').getByText('$1,500')).toBeVisible()
  expect(region('Open pipeline').getByText('$150')).toBeVisible()
  expect(region('New').getByText('$1,500')).toBeVisible()
  expect(region('New').getByText('$150 exp.')).toBeVisible()
  expect(region('Won').getByText('Won $9,000')).toBeVisible()
  expect(region('Won').getByText('$9,000 exp.')).toBeVisible()
})

test('open cards show everything and closed cards only the essentials', async () => {
  mockApi({ 'GET /deals': deals })
  renderApp(<PipelinePage />)
  const alpha = await screen.findByRole('button', { name: /^Alpha/ })
  for (const text of ['Kestrel', '$1,000', '10%', '1 Jan 2020', 'Ana', 'Late']) {
    expect(alpha).toHaveTextContent(text)
  }
  const gamma = screen.getByRole('button', { name: /^Gamma/ })
  expect(gamma).toHaveTextContent('$9,000')
  expect(gamma).not.toHaveTextContent('Kestrel')
})

test('every column can add a deal at its own stage', async () => {
  mockApi({ 'GET /deals': deals, 'GET /organizations': [anOrganization()], 'GET /contacts': [] })
  renderApp(<PipelinePage />)
  await screen.findByText('Alpha')
  await userEvent.click(region('Lost').getByRole('button', { name: 'Add deal' }))
  expect(await within(screen.getByRole('dialog')).findByLabelText('Stage')).toHaveValue('lost')
})

function Moves({ saved }: { saved: Deal[] }) {
  const { deals: shown, move } = useMoves(saved)
  return (
    <>
      <output>{shown.map((deal) => `${deal.name}:${deal.stage}`).join(' ')}</output>
      <button type="button" onClick={() => void move({ id: 1, stage: 'won', index: 0 })}>
        Win Alpha
      </button>
      <button type="button" onClick={() => void move({ id: 2, stage: 'lost', index: 0 })}>
        Lose Beta
      </button>
    </>
  )
}

test('a move shows before the server has replied', async () => {
  let reply = (_: Deal) => {}
  mockApi({ 'POST /deals/1/move': () => new Promise<Deal>((resolve) => (reply = resolve)) })
  renderApp(<Moves saved={deals} />)
  await userEvent.click(screen.getByRole('button', { name: 'Win Alpha' }))
  expect(screen.getByRole('status')).toHaveTextContent('Alpha:won Beta:new Gamma:won')
  reply(applyMove(deals, { id: 1, stage: 'won', index: 0 }, today())[0]!)
})

test('when saving a move fails, only that card goes back, with a message', async () => {
  let fail = () => {}
  mockApi({
    'POST /deals/1/move': () => new Promise((_, reject) => (fail = () => reject(new TypeError('Failed')))),
    'POST /deals/2/move': () => new Promise(() => {}),
  })
  renderApp(<Moves saved={deals} />)
  await userEvent.click(screen.getByRole('button', { name: 'Win Alpha' }))
  await userEvent.click(screen.getByRole('button', { name: 'Lose Beta' }))
  expect(screen.getByRole('status')).toHaveTextContent('Alpha:won Beta:lost Gamma:won')

  fail()

  await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Alpha:new Beta:lost Gamma:won'))
  expect(await screen.findByText("Alpha couldn't be moved, so it's back where it was.")).toBeVisible()
})
