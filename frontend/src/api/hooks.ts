import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query'
import { applyMove, type Move } from '../lib/board'
import { today } from '../lib/dates'
import { get, request } from './client'
import type {
  ActivityInput,
  ActivityTarget,
  Contact,
  ContactInput,
  ContactPage,
  Dashboard,
  Deal,
  DealInput,
  DeleteImpact,
  Entry,
  Organization,
  OrganizationInput,
  OrganizationPage,
} from './types'

export type RecordKind = 'organizations' | 'contacts' | 'deals'
export type DeletableKind = RecordKind | 'activities'

const DELETE_IMPACT = 'delete-impact'

// Reading. The first part of each key is the kind of record and the second its id.

export const useOrganizations = () =>
  useQuery({ queryKey: ['organizations'], queryFn: () => get<Organization[]>('/organizations') })

export const useContacts = () =>
  useQuery({ queryKey: ['contacts'], queryFn: () => get<Contact[]>('/contacts') })

export const useDeals = () => useQuery({ queryKey: ['deals'], queryFn: () => get<Deal[]>('/deals') })

export const useOrganization = (id: number) =>
  useQuery({ queryKey: ['organizations', id], queryFn: () => get<OrganizationPage>(`/organizations/${id}`) })

export const useContact = (id: number) =>
  useQuery({ queryKey: ['contacts', id], queryFn: () => get<ContactPage>(`/contacts/${id}`) })

export const useDeal = (id: number) =>
  useQuery({ queryKey: ['deals', id], queryFn: () => get<Deal>(`/deals/${id}`) })

export const useTimeline = (kind: 'contacts' | 'deals', id: number) =>
  useQuery({ queryKey: [kind, id, 'timeline'], queryFn: () => get<Entry[]>(`/${kind}/${id}/timeline`) })

/** Never kept, so the figures are worked out afresh each time the dashboard is opened. */
export const useDashboard = () =>
  useQuery({ queryKey: ['dashboard'], queryFn: () => get<Dashboard>('/dashboard'), gcTime: 0 })

export const useDeleteImpact = (kind: RecordKind, id: number) =>
  useQuery({
    queryKey: [DELETE_IMPACT, kind, id],
    queryFn: () => get<DeleteImpact>(`/${kind}/${id}/delete-impact`),
    gcTime: 0,
  })

// Changing. Records show up on each other's screens, so any change refreshes whatever is on show
// and marks the rest to be read again when next opened.

function refresh(client: QueryClient, deleted?: { kind: DeletableKind; id: number }) {
  return client.invalidateQueries({
    predicate: ({ queryKey: [kind, id] }) =>
      // Asking again about a record that has just been deleted would only fail.
      kind !== DELETE_IMPACT && !(deleted && kind === deleted.kind && id === deleted.id),
  })
}

function useChange<Input, Result>(change: (input: Input) => Promise<Result>) {
  const client = useQueryClient()
  return useMutation({ mutationFn: change, onSuccess: () => refresh(client) })
}

/** Adds a record, or saves the one with the given id. */
function useSave<Input, Result>(kind: RecordKind, id: number | undefined) {
  return useChange((input: Input) =>
    id === undefined ? request<Result>('POST', `/${kind}`, input) : request<Result>('PUT', `/${kind}/${id}`, input),
  )
}

export const useSaveOrganization = (id?: number) => useSave<OrganizationInput, Organization>('organizations', id)
export const useSaveContact = (id?: number) => useSave<ContactInput, Contact>('contacts', id)
export const useSaveDeal = (id?: number) => useSave<DealInput, Deal>('deals', id)

/** Deletes a record. `onDeleted` runs before the refresh, so a page can close before it's missed. */
export function useDelete(kind: DeletableKind, id: number, onDeleted: () => void) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: () => request<void>('DELETE', `/${kind}/${id}`),
    onSuccess: () => {
      onDeleted()
      return refresh(client, { kind, id })
    },
  })
}

export const useMoveDeal = () => {
  const client = useQueryClient()
  return useMutation({
    mutationFn: ({ id, stage, index }: Move) => request<Deal>('POST', `/deals/${id}/move`, { stage, index }),
    onSuccess: (_deal, move) => {
      client.setQueryData<Deal[]>(['deals'], (deals) => deals && applyMove(deals, move, today()))
      return refresh(client)
    },
    // One at a time, so that quick moves reach the server in the order they were made.
    scope: { id: 'move-deal' },
  })
}

export const useLogActivity = () =>
  useChange((input: ActivityInput & ActivityTarget) => request<Entry>('POST', '/activities', input))

export const useSaveActivity = (id: number) =>
  useChange((input: ActivityInput) => request<Entry>('PUT', `/activities/${id}`, input))

export const useMarkDone = () =>
  useChange(({ id, done }: { id: number; done: boolean }) =>
    request<Entry>('PATCH', `/activities/${id}/done`, { done }),
  )
