import { useQuery } from '@tanstack/react-query'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test } from 'vitest'
import { get } from '../api/client'
import { ContactForm } from '../features/contacts/ContactForm'
import { DealForm } from '../features/deals/DealForm'
import { LogActivityAnywhereForm } from '../features/activities/ActivityForm'
import { mockApi, renderApp } from '../test/render'
import { Loaded } from './States'

function Thing() {
  const thing = useQuery({ queryKey: ['thing'], queryFn: () => get<{ name: string }>('/thing') })
  return (
    <>
      <button onClick={() => void thing.refetch()}>Refresh</button>
      <Loaded query={thing}>{({ name }) => <h1>{name}</h1>}</Loaded>
    </>
  )
}

test('a record that has since been deleted is no longer shown', async () => {
  let reply = () => Response.json({ name: 'Ana Sousa' })
  mockApi({ 'GET /thing': () => reply() })
  renderApp(<Thing />)
  await screen.findByRole('heading', { name: 'Ana Sousa' })
  reply = () => Response.json({ detail: 'This contact no longer exists' }, { status: 404 })
  await userEvent.click(screen.getByRole('button', { name: 'Refresh' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('This contact no longer exists')
  expect(screen.queryByRole('heading')).toBeNull()
})

test('a record stays on show when it only couldn’t be refreshed', async () => {
  let reply = () => Response.json({ name: 'Ana Sousa' })
  let asked = 0
  mockApi({ 'GET /thing': () => (asked++, reply()) })
  renderApp(<Thing />)
  await screen.findByRole('heading', { name: 'Ana Sousa' })
  reply = () => new Response('', { status: 502 })
  await userEvent.click(screen.getByRole('button', { name: 'Refresh' }))
  await expect.poll(() => asked).toBe(2)
  expect(screen.getByRole('heading', { name: 'Ana Sousa' })).toBeVisible()
})

test.each([
  ['deal', <DealForm onClose={() => {}} />],
  ['contact', <ContactForm onClose={() => {}} />],
  ['activity', <LogActivityAnywhereForm onClose={() => {}} />],
])('a new %s form that can’t load its choices says so, and can try again', async (_name, form) => {
  let reply = () => new Response('', { status: 502 })
  const answer = () => reply()
  mockApi({ 'GET /organizations': answer, 'GET /contacts': answer, 'GET /deals': answer })
  renderApp(form)
  expect(await screen.findByRole('alert')).toHaveTextContent('Accountable isn\'t responding')
  reply = () => Response.json([])
  await userEvent.click(screen.getByRole('button', { name: 'Try again' }))
  expect(await screen.findByLabelText(/^(Name|Description)$/)).toBeVisible()
})
