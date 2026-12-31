import { render, screen } from '@testing-library/react'
import { beforeEach, expect, test, vi } from 'vitest'
import { App } from './App'

// Chrome's scrollTo returns a promise.
beforeEach(() => vi.stubGlobal('scrollTo', vi.fn(async () => {})))

test('the five sections are always at hand, and an unknown address says so', () => {
  window.history.replaceState(null, '', '/nowhere')
  render(<App />)
  expect(screen.getAllByRole('link').map((link) => link.textContent)).toEqual([
    'Dashboard',
    'Pipeline',
    'Deals',
    'Contacts',
    'Organizations',
    'Dashboard',
  ])
  expect(screen.getByRole('heading', { name: 'Page not found' })).toBeVisible()
})
