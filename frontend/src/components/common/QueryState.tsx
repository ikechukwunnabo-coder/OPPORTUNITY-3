import type { ReactNode } from 'react'
import { Button, StateBlock } from '../ui'
import { errorMessage } from '../../lib/apiClient'

type QueryLike = {
  isPending: boolean
  isError: boolean
  error: unknown
  refetch: () => unknown
}

type QueryStateProps = {
  query: QueryLike
  loadingLabel?: string
  errorLabel?: string
  children: ReactNode
}

export function QueryState({
  query,
  loadingLabel = 'Loading data',
  errorLabel = 'We could not load this data.',
  children,
}: QueryStateProps) {
  if (query.isPending) {
    return <StateBlock variant="loading" title={loadingLabel} description="Please wait a moment." />
  }

  if (query.isError) {
    return (
      <StateBlock
        variant="error"
        title={errorLabel}
        description={errorMessage(query.error)}
        action={
          <Button variant="secondary" onClick={() => void query.refetch()}>
            Try again
          </Button>
        }
      />
    )
  }

  return <>{children}</>
}
