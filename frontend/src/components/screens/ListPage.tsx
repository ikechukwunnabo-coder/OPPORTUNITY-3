import type { ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Card, Icon, StatusPill, type Column, DataTable } from '../ui'
import { PageHeader } from './PageHeader'

export type PageAction = {
  label: string
  to?: string
  onClick?: () => void
  disabled?: boolean
  disabledReason?: string
  variant?: 'primary' | 'secondary' | 'gold' | 'ghost' | 'danger'
}

type ListPageProps<T> = {
  title: string
  description: string
  columns: Column<T>[]
  rows: T[]
  action?: PageAction
  emptyMessage?: string
  caption: string
  pagination?: ReactNode
  children?: ReactNode
}

export function ListPage<T extends { id: string }>({
  title,
  description,
  columns,
  rows,
  action,
  emptyMessage,
  caption,
  pagination,
  children,
}: ListPageProps<T>) {
  const navigate = useNavigate()

  function runAction() {
    if (!action) return
    if (action.onClick) action.onClick()
    else if (action.to) navigate(action.to)
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title={title}
        description={description}
        actions={
          action ? (
            <Button
              variant={action.variant ?? 'primary'}
              disabled={action.disabled}
              title={action.disabled ? action.disabledReason : undefined}
              onClick={runAction}
            >
              {!action.disabled ? <Icon name="plus" size={16} /> : null}
              {action.label}
            </Button>
          ) : null
        }
      />
      {children}
      <Card title="Records" description="Live records from your workspace">
        <div className="mb-3 flex items-center justify-between gap-4">
          <p className="text-sm font-semibold text-deep-navy">{rows.length} records on this page</p>
          <StatusPill>{rows.length === 0 ? 'Empty state' : 'Live'}</StatusPill>
        </div>
        <DataTable columns={columns} rows={rows} emptyMessage={emptyMessage} caption={caption} />
        {pagination ? <div className="mt-4">{pagination}</div> : null}
      </Card>
    </div>
  )
}