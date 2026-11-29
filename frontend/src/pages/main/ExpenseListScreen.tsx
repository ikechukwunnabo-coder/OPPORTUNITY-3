import { useEffect, useState } from 'react'
import { useBusiness } from '../../api/businesses'
import { useExpenses } from '../../api/expenses'
import { PaginationControls, QueryState } from '../../components/common'
import { ListPage } from '../../components/screens'
import { Input, StatusPill, type Column } from '../../components/ui'
import { formatDate, formatMoney } from '../../lib/format'
import { useOfflineSync } from '../../offline/offlineContext'
import { offlineDb } from '../../offline/db'
import type { OfflineRecord } from '../../offline/types'
import type { Expense } from '../../types/api'

const pageSize = 20

type ExpenseRow = Expense & { syncStatus?: string }

function toExpenseRow(record: OfflineRecord, fallbackCurrency: string): ExpenseRow {
  const payload = record.payload as Partial<Expense>
  return {
    id: record.id,
    business: record.businessId,
    category: payload.category ?? null,
    description: String(payload.description ?? 'Offline expense'),
    amount: String(payload.amount ?? '0'),
    currency: String(payload.currency ?? fallbackCurrency),
    expense_date: String(payload.expense_date ?? record.createdAt),
    payment_method: payload.payment_method,
    reference: payload.reference,
    syncStatus: record.status === 'synced' ? 'Synced' : 'Pending sync',
  }
}

export function ExpenseListScreen() {
  const business = useBusiness()
  const { isOnline } = useOfflineSync()
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [offlineRows, setOfflineRows] = useState<ExpenseRow[]>([])
  const expenses = useExpenses({ page, page_size: pageSize, search, ordering: '-expense_date' })
  const currency = business.data?.currency ?? 'NGN'

  useEffect(() => {
    if (isOnline) return
    void offlineDb.expenses.toArray().then((records) => {
      setOfflineRows(records.map((record) => toExpenseRow(record, currency)))
    })
  }, [currency, isOnline])

  const columns: Column<ExpenseRow>[] = [
    { key: 'description', label: 'Expense' },
    { key: 'expense_date', label: 'Date', render: (row) => formatDate(row.expense_date) },
    { key: 'payment_method', label: 'Method' },
    { key: 'amount', label: 'Amount', align: 'right', render: (row) => formatMoney(row.amount, currency) },
    {
      key: 'syncStatus',
      label: 'Status',
      render: (row) => (
        <StatusPill variant={row.syncStatus === 'Pending sync' ? 'warning' : 'success'}>
          {row.syncStatus ?? 'Live'}
        </StatusPill>
      ),
    },
  ]

  const list = (rows: ExpenseRow[], count: number, sourceLabel: string) => (
    <ListPage
      title="Expenses"
      description="Track operating costs and who recorded them."
      columns={columns}
      rows={rows}
      caption="Expense records"
      emptyMessage="No expenses found. Record an expense to get started."
      action={{ label: 'Add expense', to: '/app/expenses/new' }}
      sourceLabel={sourceLabel}
      pagination={<PaginationControls page={page} count={count} pageSize={pageSize} onPageChange={setPage} />}
    >
      <Input
        type="search"
        value={search}
        onChange={(event) => {
          setSearch(event.target.value)
          setPage(1)
        }}
        placeholder="Search expenses"
        aria-label="Search expenses"
      />
    </ListPage>
  )

  if (!isOnline) {
    const term = search.toLowerCase()
    const rows = offlineRows.filter((row) =>
      [row.description, row.reference ?? '', row.payment_method ?? ''].some((value) =>
        value.toLowerCase().includes(term),
      ),
    )
    return list(rows, rows.length, 'Offline queue')
  }

  return (
    <QueryState query={expenses} loadingLabel="Loading expenses">
      {list(expenses.data?.results ?? [], expenses.data?.count ?? 0, 'Live')}
    </QueryState>
  )
}
