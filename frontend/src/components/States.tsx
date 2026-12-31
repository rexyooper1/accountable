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
  if (query.data !== undefined) return children(query.data)
  if (query.isPending) return <Loading />
  const missing = query.error instanceof ApiError && query.error.status === 404
  return (
    <div className={styles.state} role="alert">
      <p>{messageOf(query.error)}</p>
      {!missing && (
        <Button variant="secondary" onClick={() => void query.refetch()}>
          Try again
        </Button>
      )}
    </div>
  )
}
