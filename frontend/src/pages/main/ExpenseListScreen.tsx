import { useState } from 'react'
import { useBusiness } from '../../api/businesses'
import { useExpenses } from '../../api/expenses'
import { PaginationControls, QueryState } from '../../components/common'
import { ListPage } from '../../components/screens'
import { Input, type Column } from '../../components/ui'
import { formatDate, formatMoney } from '../../lib/format'
import type { Expense } from '../../types/api'

const pageSize = 20

export function ExpenseListScreen() {
  const business = useBusiness()
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const expenses = useExpenses({ page, page_size: pageSize, search, ordering: '-expense_date' })
  const currency = business.data?.currency ?? 'NGN'
  const rows = expenses.data?.results ?? []

  const columns: Column<Expense>[] = [
    { key: 'description', label: 'Expense' },
    { key: 'expense_date', label: 'Date', render: (row) => formatDate(row.expense_date) },
    { key: 'payment_method', label: 'Method' },
    { key: 'amount', label: 'Amount', align: 'right', render: (row) => formatMoney(row.amount, currency) },
  ]

  return (
    <QueryState query={expenses} loadingLabel="Loading expenses">
      <ListPage
        title="Expenses"
        description="Track operating costs and who recorded them."
        columns={columns}
        rows={rows}
        caption="Expense records"
        emptyMessage="No expenses found. Record an expense to get started."
        action={{ label: 'Add expense', to: '/app/expenses/new' }}
        pagination={
          <PaginationControls
            page={page}
            count={expenses.data?.count ?? 0}
            pageSize={pageSize}
            onPageChange={setPage}
          />
        }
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
    </QueryState>
  )
}
