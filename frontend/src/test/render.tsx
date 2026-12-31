import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import type { ReactNode } from 'react'
import { MemoryRouter } from 'react-router'
import { Toaster } from 'sonner'
import { vi } from 'vitest'

export function renderApp(ui: ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>{ui}</MemoryRouter>
      <Toaster />
    </QueryClientProvider>,
  )
}

export interface Sent {
  request: string
  body: any
}

type Reply = unknown | ((body: any) => unknown)

/** Answers the app's requests from a list such as { 'GET /deals': [...] }, and records what was sent. */
export function mockApi(replies: Record<string, Reply>): Sent[] {
  const sent: Sent[] = []
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init: RequestInit = {}) => {
      const request = `${init.method ?? 'GET'} ${url.replace('/api', '')}`
      const body = init.body ? JSON.parse(String(init.body)) : undefined
      if (init.method && init.method !== 'GET') sent.push({ request, body })
      if (!(request in replies)) throw new Error(`Unexpected request: ${request}`)
      const reply = replies[request]
      const result = typeof reply === 'function' ? await reply(body) : reply
      return result instanceof Response ? result : Response.json(result)
    }),
  )
  return sent
}
