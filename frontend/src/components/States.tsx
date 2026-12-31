import type { UseQueryResult } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { ApiError, messageOf } from '../api/client'
import { Button } from './Button'
import styles from './States.module.css'

export const Loading = () => (
  <p className={styles.state} role="status">
    Loading
  </p>
)

export const Empty = ({ children }: { children: ReactNode }) => <p className={styles.state}>{children}</p>

interface LoadedProps<T> {
  query: UseQueryResult<T>
  children: (data: T) => ReactNode
}

/** Shows what a query found, or that it's loading, or what went wrong with a way to try again. */
export function Loaded<T>({ query, children }: LoadedProps<T>) {
  const missing = query.error instanceof ApiError && query.error.status === 404
  // What was found before stays on show if it can't be refreshed, unless the record has gone.
  if (query.data !== undefined && !missing) return children(query.data)
  if (query.isPending) return <Loading />
  return <Problem error={query.error} onRetry={missing ? undefined : () => void query.refetch()} />
}

/** What went wrong, with a way to try again when that could help. */
export function Problem({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  return (
    <div className={styles.state} role="alert">
      <p>{messageOf(error)}</p>
      {onRetry && (
        <Button variant="secondary" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  )
}
