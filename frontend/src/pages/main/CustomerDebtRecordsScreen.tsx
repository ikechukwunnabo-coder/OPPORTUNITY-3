import { useBusiness } from '../../api/businesses'
import { useCustomerDebts } from '../../api/reports'
import { QueryState } from '../../components/common'
import { PageHeader } from '../../components/screens'
import { Card, DataTable, type Column } from '../../components/ui'
import { formatMoney } from '../../lib/format'

type DebtRow = { customer_id: string; customer: string; balance: string }

export function CustomerDebtRecordsScreen() {
  const business = useBusiness()
  const debts = useCustomerDebts()
  const currency = business.data?.currency ?? 'NGN'

  const columns: Column<DebtRow>[] = [
    { key: 'customer', label: 'Customer' },
    { key: 'balance', label: 'Outstanding balance', align: 'right', render: (row) => formatMoney(row.balance, currency) },
  ]

  return (
    <div className="space-y-5">
      <PageHeader
        title="Customer debt records"
        description="Customers with outstanding balances from credit sales."
      />
      <QueryState query={debts} loadingLabel="Loading debt records">
        <Card title="Outstanding debts">
          <div className="mb-4 grid gap-4 sm:grid-cols-2">
            <div className="rounded-lg border border-line bg-ivory/60 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-ink">Customers with debt</p>
              <p className="mt-1 text-2xl font-bold text-deep-navy">{debts.data?.customers_with_debt ?? 0}</p>
            </div>
            <div className="rounded-lg border border-line bg-ivory/60 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-ink">Total outstanding</p>
              <p className="mt-1 text-2xl font-bold text-deep-navy">
                {formatMoney(debts.data?.total_outstanding ?? '0', currency)}
              </p>
            </div>
          </div>
          <DataTable
            columns={columns}
            rows={(debts.data?.rows ?? []).map((row) => ({ ...row, id: row.customer_id }))}
            caption="Customer debt records"
            emptyMessage="No customers currently have outstanding balances."
          />
        </Card>
      </QueryState>
    </div>
  )
}
