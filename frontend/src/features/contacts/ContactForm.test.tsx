import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'
import { aContact } from '../../test/records'
import { mockApi, renderApp } from '../../test/render'
import { ContactForm } from './ContactForm'

async function show() {
  const sent = mockApi({ 'GET /organizations': [], 'POST /contacts': aContact() })
  const onClose = vi.fn()
  renderApp(<ContactForm onClose={onClose} />)
  await screen.findByLabelText('Name')
  return { sent, onClose, user: userEvent.setup() }
}

test('a new contact is a lead', async () => {
  await show()
  expect(screen.getByLabelText('Status')).toHaveValue('lead')
})

test('an email must look like one before the contact is saved', async () => {
  const { user, sent, onClose } = await show()
  await user.type(screen.getByLabelText('Name'), 'Ana')
  await user.type(screen.getByLabelText('Email'), 'ana@example')
  await user.click(screen.getByRole('button', { name: 'Add contact' }))
  await waitFor(() =>
    expect(screen.getByLabelText('Email')).toHaveAccessibleDescription(
      'Enter an email address like name@example.com',
    ),
  )
  expect(sent).toEqual([])

  await user.type(screen.getByLabelText('Email'), '.com')
  await user.click(screen.getByRole('button', { name: 'Add contact' }))
  await waitFor(() => expect(onClose).toHaveBeenCalled())
  expect(sent[0]!.body).toMatchObject({ name: 'Ana', email: 'ana@example.com', status: 'lead', phone: null })
})
