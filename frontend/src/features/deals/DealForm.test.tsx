import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'
import type { Deal, Stage } from '../../api/types'
import { today } from '../../lib/dates'
import { aContact, aDeal, anOrganization } from '../../test/records'
import { mockApi, renderApp } from '../../test/render'
import { DealForm } from './DealForm'

async function show(props: { deal?: Deal; stage?: Stage } = {}, replies = {}) {
  const sent = mockApi({
    'GET /organizations': [anOrganization({ id: 1, name: 'Kestrel' }), anOrganization({ id: 2, name: 'Lumen' })],
    'GET /contacts': [
      aContact({ id: 1, name: 'Ana', organization_id: 2, organization_name: 'Lumen' }),
      aContact({ id: 2, name: 'Joel', organization_id: 1 }),
      aContact({ id: 3, name: 'Zoe' }),
    ],
    'POST /deals': aDeal(),
    'PUT /deals/1': aDeal(),
    ...replies,
  })
  const onClose = vi.fn()
  renderApp(<DealForm onClose={onClose} {...props} />)
  await screen.findByLabelText('Name')
  return { sent, onClose, user: userEvent.setup() }
}

const field = (label: string) => screen.getByLabelText<HTMLInputElement>(label)

test('a new deal starts at New with its usual probability', async () => {
  await show()
  expect(field('Stage')).toHaveValue('new')
  expect(field('Probability (%)')).toHaveValue('10')
})

test('it can start at the stage of the column it was added from', async () => {
  await show({ stage: 'negotiation' })
  expect(field('Stage')).toHaveValue('negotiation')
  expect(field('Probability (%)')).toHaveValue('75')
})

test('choosing a stage fills in its probability, which can then be changed', async () => {
  const { user, sent } = await show({ deal: aDeal({ probability: 33 }) })
  expect(field('Probability (%)')).toHaveValue('33')

  await user.selectOptions(field('Stage'), 'proposal')
  expect(field('Probability (%)')).toHaveValue('50')

  await user.clear(field('Probability (%)'))
  await user.type(field('Probability (%)'), '65')
  await user.click(screen.getByRole('button', { name: 'Save' }))

  await waitFor(() => expect(sent).toHaveLength(1))
  expect(sent[0]).toMatchObject({ request: 'PUT /deals/1', body: { stage: 'proposal', probability: 65 } })
})

test('choosing Won fills in today, and going back restores the date', async () => {
  const { user } = await show({ deal: aDeal({ close_date: '2027-03-01' }) })
  await user.selectOptions(field('Stage'), 'won')
  expect(field('Actual close date')).toHaveValue(today())
  await user.selectOptions(field('Stage'), 'new')
  expect(field('Expected close date')).toHaveValue('2027-03-01')
})

test('problems show beside each field and nothing is saved', async () => {
  const { user, sent, onClose } = await show()
  await user.clear(field('Probability (%)'))
  await user.type(field('Probability (%)'), '101')
  await user.type(field('Value (USD)'), '-5')
  await user.click(screen.getByRole('button', { name: 'Add deal' }))

  await waitFor(() => expect(field('Name')).toHaveAccessibleDescription('Enter a name'))
  expect(field('Organization')).toHaveAccessibleDescription('Choose an organization')
  expect(field('Value (USD)')).toHaveAccessibleDescription('Enter a value of zero or more')
  expect(field('Probability (%)')).toHaveAccessibleDescription('Enter a whole number from 0 to 100')
  expect(sent).toEqual([])
  expect(onClose).not.toHaveBeenCalled()
})

test('a value can be typed with a dollar sign, commas and cents', async () => {
  const { user, sent, onClose } = await show()
  await user.type(field('Name'), 'Website')
  await user.selectOptions(field('Organization'), 'Kestrel')
  await user.type(field('Value (USD)'), '$12,500.75')
  await user.click(screen.getByRole('button', { name: 'Add deal' }))

  await waitFor(() => expect(onClose).toHaveBeenCalled())
  expect(sent).toEqual([
    {
      request: 'POST /deals',
      body: {
        name: 'Website',
        stage: 'new',
        value: 12500.75,
        organization_id: 1,
        contact_id: null,
        probability: 10,
        close_date: null,
      },
    },
  ])
})

test('the main contact picker lists the organization’s own contacts first', async () => {
  const { user } = await show()
  await user.selectOptions(field('Organization'), 'Kestrel')
  const [theirs, others] = within(field('Main contact')).getAllByRole('group')
  expect(theirs).toHaveAttribute('label', 'At Kestrel')
  expect(within(theirs!).getAllByRole('option').map((option) => option.textContent)).toEqual(['Joel'])
  expect(others).toHaveAttribute('label', 'Everyone else')
  expect(within(others!).getAllByRole('option').map((option) => option.textContent)).toEqual(['Ana (Lumen)', 'Zoe'])
})

test('a problem the server finds shows beside its field', async () => {
  const { user, onClose } = await show(
    { deal: aDeal() },
    {
      'PUT /deals/1': () =>
        Response.json(
          { detail: 'Some fields need another look', fields: { organization_id: 'This organization no longer exists' } },
          { status: 422 },
        ),
    },
  )
  await user.click(screen.getByRole('button', { name: 'Save' }))
  await waitFor(() =>
    expect(field('Organization')).toHaveAccessibleDescription('This organization no longer exists'),
  )
  expect(onClose).not.toHaveBeenCalled()
})

test('when saving fails, the form stays open and says so', async () => {
  const { user, onClose } = await show(
    { deal: aDeal() },
    { 'PUT /deals/1': () => Promise.reject(new TypeError('Failed to fetch')) },
  )
  await user.click(screen.getByRole('button', { name: 'Save' }))
  expect(await screen.findByRole('alert')).toHaveTextContent("Accountable isn't responding")
  expect(onClose).not.toHaveBeenCalled()
})
