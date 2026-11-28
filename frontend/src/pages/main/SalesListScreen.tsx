import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useBusiness } from '../../api/businesses'
import { useSales } from '../../api/sales'
import { PaginationControls, QueryState } from '../../components/common'
import { ListPage } from '../../components/screens'
import { Input, StatusPill, type Column } from '../../components/ui'
import { formatDate, formatMoney } from '../../lib/format'
import type { Sale } from '../../types/api'

const pageSize = 20

export function SalesListScreen() {
  const navigate = useNavigate()
  const business = useBusiness()
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const sales = useSales({ page, page_size: pageSize, search, ordering: '-sale_date' })
  const currency = business.data?.currency ?? 'NGN'
  const rows = sales.data?.results ?? []

  const columns: Column<Sale>[] = [
    { key: 'reference', label: 'Reference' },
    { key: 'sale_date', label: 'Date', render: (row) => formatDate(row.sale_date) },
    {
      key: 'status',
      label: 'Status',
      render: (row) => <StatusPill variant={row.status === 'voided' ? 'error' : row.status === 'completed' ? 'success' : 'neutral'}>{row.status}</StatusPill>,
    },
    { key: 'total_amount', label: 'Total', align: 'right', render: (row) => formatMoney(row.total_amount, currency) },
    { key: 'balance_amount', label: 'Balance', align: 'right', render: (row) => formatMoney(row.balance_amount, currency) },
  ]

  return (
    <QueryState query={sales} loadingLabel="Loading sales">
      <ListPage
        title="Sales"
        description="Review every sale, its payments, and outstanding balance."
        columns={columns}
        rows={rows}
        caption="Sales records"
        emptyMessage="No sales found. Record your first sale to get started."
        action={{ label: 'New sale', to: '/app/sales/new' }}
        pagination={
          <PaginationControls
            page={page}
            count={sales.data?.count ?? 0}
            pageSize={pageSize}
            onPageChange={setPage}
          />
        }
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Input
            type="search"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value)
              setPage(1)
            }}
            placeholder="Search by reference, customer, or note"
            aria-label="Search sales"
          />
          <p className="text-xs text-ink">Select a row to open full sale details.</p>
        </div>
        <div className="mt-2 flex flex-wrap gap-2">
          {rows.map((sale) => (
            <button
              key={sale.id}
              type="button"
              onClick={() => navigate(`/app/sales/${sale.id}`)}
              className="text-sm font-semibold text-navy underline"
            >
              {sale.reference}
            </button>
          ))}
        </div>
      </ListPage>
    </QueryState>
  )
}
