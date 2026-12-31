import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useState } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router'
import { Toaster } from 'sonner'
import { ApiError } from './api/client'
import { AppShell } from './components/AppShell'
import { PageHeader } from './components/PageHeader'
import { BackLink } from './components/RecordPage'
import { ContactPage } from './features/contacts/ContactPage'
import { ContactsPage } from './features/contacts/ContactsPage'
import { DashboardPage } from './features/dashboard/DashboardPage'
import { DealPage } from './features/deals/DealPage'
import { DealsPage } from './features/deals/DealsPage'
import { OrganizationPage } from './features/organizations/OrganizationPage'
import { OrganizationsPage } from './features/organizations/OrganizationsPage'
import { PipelinePage } from './features/pipeline/PipelinePage'

export function App() {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            // Everything runs on this computer, so a request that was turned down stays that way.
            retry: (failures, error) => failures < 1 && !(error instanceof ApiError && error.status === 404),
            retryDelay: 300,
            networkMode: 'always',
          },
          mutations: { networkMode: 'always' },
        },
      }),
  )

  return (
    <QueryClientProvider client={client}>
      <BrowserRouter>
        <Routes>
          <Route element={<AppShell />}>
            <Route index element={<DashboardPage />} />
            <Route path="pipeline" element={<PipelinePage />} />
            <Route path="deals" element={<DealsPage />} />
            <Route path="deals/:id" element={<DealPage />} />
            <Route path="contacts" element={<ContactsPage />} />
            <Route path="contacts/:id" element={<ContactPage />} />
            <Route path="organizations" element={<OrganizationsPage />} />
            <Route path="organizations/:id" element={<OrganizationPage />} />
            <Route path="*" element={<PageNotFound />} />
          </Route>
        </Routes>
      </BrowserRouter>
      <Toaster position="bottom-right" toastOptions={{ style: { font: '500 14px var(--sans)', color: 'var(--ink)' } }} />
    </QueryClientProvider>
  )
}

const PageNotFound = () => (
  <PageHeader
    title="Page not found"
    summary="There's nothing at this address."
    back={<BackLink to="/" label="Dashboard" />}
  />
)
