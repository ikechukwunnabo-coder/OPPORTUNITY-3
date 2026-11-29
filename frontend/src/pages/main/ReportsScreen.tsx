import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { z } from 'zod'
import { useBusiness } from '../../api/businesses'
import {
  reportsApi,
  useCustomerDebts,
  useExpenseSummary,
  useInventorySummary,
  useProfitAndLoss,
  useSalesSummary,
} from '../../api/reports'
import { FormErrorSummary, QueryState, RhfInput } from '../../components/common'
import { PageHeader } from '../../components/screens'
import { Button, Card, DataTable, useToast, type Column } from '../../components/ui'
import { errorMessage } from '../../lib/apiClient'
import { formatMoney, monthEndISO, monthStartISO } from '../../lib/format'

const schema = z
  .object({
    date_from: z.string().min(1, 'Choose a start date.'),
    date_to: z.string().min(1, 'Choose an end date.'),
  })
  .refine((values) => values.date_to >= values.date_from, {
    path: ['date_to'],
    message: 'End date must be on or after start date.',
  })

type Values = z.infer<typeof schema>
type DebtRow = { customer_id: string; customer: string; balance: string }
type LowStockRow = { id: string; name: string; stock: string; reorder_level: string }

export function ReportsScreen() {
  const navigate = useNavigate()
  const business = useBusiness()
  const toast = useToast()
  const currency = business.data?.currency ?? 'NGN'
  const [exporting, setExporting] = useState(false)
  const [filters, setFilters] = useState<Values>({ date_from: monthStartISO(), date_to: monthEndISO() })
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: filters })

  const sales = useSalesSummary(filters)
  const expenses = useExpenseSummary(filters)
  const inventory = useInventorySummary()
  const debts = useCustomerDebts()
  const profit = useProfitAndLoss(filters)

  const debtColumns: Column<DebtRow>[] = [
    { key: 'customer', label: 'Customer' },
    { key: 'balance', label: 'Balance', align: 'right', render: (row) => formatMoney(row.balance, currency) },
  ]
  const stockColumns: Column<LowStockRow>[] = [
    { key: 'name', label: 'Product' },
    { key: 'stock', label: 'Stock', align: 'right' },
    { key: 'reorder_level', label: 'Reorder at', align: 'right' },
  ]

  const exportCsv = async () => {
    setExporting(true)
    try {
      const blob = await reportsApi.salesCsv(filters)
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `smartbiz-sales-${filters.date_from}-to-${filters.date_to}.csv`
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
      toast.notify('Sales CSV downloaded.')
    } catch (error) {
      toast.notify(errorMessage(error))
    } finally {
      setExporting(false)
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Reports"
        description="Live figures calculated by the server from synchronised sales, expenses, stock, and customer records."
      />
      <Card title="Export" description="Download the filtered sales rows as a CSV file.">
        <Button type="button" loading={exporting} onClick={() => void exportCsv()}>
          Export sales CSV
        </Button>
      </Card>
      <Card title="Report period">
        <form noValidate onSubmit={handleSubmit(setFilters)} className="grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <RhfInput name="date_from" label="From" type="date" register={register} errors={errors} required />
          <RhfInput name="date_to" label="To" type="date" register={register} errors={errors} required />
          <Button type="submit">Apply</Button>
          <div className="sm:col-span-3">
            <FormErrorSummary messages={Object.values(errors).flatMap((error) => (error?.message ? [String(error.message)] : []))} />
          </div>
        </form>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <QueryState query={sales} loadingLabel="Loading sales summary">
          <Card
            title="Sales summary"
            actions={
              <Button variant="ghost" size="sm" onClick={() => navigate('/app/sales')} aria-label="View sales records">
                View sales
              </Button>
            }
          >
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between"><dt className="text-ink">Sales</dt><dd className="font-semibold">{sales.data?.sales_count ?? 0}</dd></div>
              <div className="flex justify-between"><dt className="text-ink">Gross sales</dt><dd className="font-semibold">{formatMoney(sales.data?.gross_sales ?? '0', currency)}</dd></div>
              <div className="flex justify-between"><dt className="text-ink">Discounts</dt><dd className="font-semibold">{formatMoney(sales.data?.discounts ?? '0', currency)}</dd></div>
              <div className="flex justify-between"><dt className="text-ink">Net sales</dt><dd className="font-semibold">{formatMoney(sales.data?.net_sales ?? '0', currency)}</dd></div>
              <div className="flex justify-between"><dt className="text-ink">Tax</dt><dd className="font-semibold">{formatMoney(sales.data?.tax ?? '0', currency)}</dd></div>
              <div className="flex justify-between"><dt className="text-ink">Total billed</dt><dd className="font-semibold">{formatMoney(sales.data?.total_billed ?? '0', currency)}</dd></div>
              <div className="flex justify-between"><dt className="text-ink">Payments received</dt><dd className="font-semibold">{formatMoney(sales.data?.payments_received ?? '0', currency)}</dd></div>
              <div className="flex justify-between"><dt className="text-ink">Outstanding</dt><dd className="font-semibold">{formatMoney(sales.data?.outstanding ?? '0', currency)}</dd></div>
            </dl>
          </Card>
        </QueryState>
        <QueryState query={expenses} loadingLabel="Loading expense summary">
          <Card
            title="Expense summary"
            actions={
              <Button variant="ghost" size="sm" onClick={() => navigate('/app/expenses')} aria-label="View expense records">
                View expenses
              </Button>
            }
          >
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between"><dt className="text-ink">Expenses</dt><dd className="font-semibold">{expenses.data?.expense_count ?? 0}</dd></div>
              <div className="flex justify-between"><dt className="text-ink">Operating expenses</dt><dd className="font-semibold">{formatMoney(expenses.data?.operating_expenses ?? '0', currency)}</dd></div>
            </dl>
          </Card>
        </QueryState>
        <QueryState query={inventory} loadingLabel="Loading inventory summary">
          <Card
            title="Inventory summary"
            actions={
              <Button variant="ghost" size="sm" onClick={() => navigate('/app/inventory')} aria-label="View inventory records">
                View inventory
              </Button>
            }
          >
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between"><dt className="text-ink">Products</dt><dd className="font-semibold">{inventory.data?.product_count ?? 0}</dd></div>
              <div className="flex justify-between"><dt className="text-ink">Stock value</dt><dd className="font-semibold">{formatMoney(inventory.data?.inventory_value ?? '0', currency)}</dd></div>
              <div className="flex justify-between"><dt className="text-ink">Low stock</dt><dd className="font-semibold">{inventory.data?.low_stock_count ?? 0}</dd></div>
            </dl>
          </Card>
        </QueryState>
        <QueryState query={debts} loadingLabel="Loading customer debts">
          <Card
            title="Customer debts"
            actions={
              <Button variant="ghost" size="sm" onClick={() => navigate('/app/customers/debts')} aria-label="View customer debt records">
                View debts
              </Button>
            }
          >
            <p className="text-sm text-ink">Total outstanding</p>
            <p className="mt-1 text-2xl font-bold text-deep-navy">{formatMoney(debts.data?.total_outstanding ?? '0', currency)}</p>
            <p className="mt-1 text-xs text-ink">{debts.data?.customers_with_debt ?? 0} customers with debt</p>
          </Card>
        </QueryState>
        <QueryState query={profit} loadingLabel="Loading profit and loss">
          <Card title="Profit and loss">
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between"><dt className="text-ink">Net revenue (ex-tax)</dt><dd className="font-semibold">{formatMoney(profit.data?.revenue ?? '0', currency)}</dd></div>
              <div className="flex justify-between"><dt className="text-ink">Cost of goods sold</dt><dd className="font-semibold">{formatMoney(profit.data?.cost_of_goods_sold ?? '0', currency)}</dd></div>
              <div className="flex justify-between"><dt className="text-ink">Gross profit</dt><dd className="font-semibold">{formatMoney(profit.data?.gross_profit ?? '0', currency)}</dd></div>
              <div className="flex justify-between"><dt className="text-ink">Operating expenses</dt><dd className="font-semibold">{formatMoney(profit.data?.operating_expenses ?? '0', currency)}</dd></div>
              <div className="flex justify-between"><dt className="text-ink">Operating profit</dt><dd className="font-semibold">{formatMoney(profit.data?.operating_profit ?? '0', currency)}</dd></div>
              <div className="flex justify-between"><dt className="text-ink">Owner contributions</dt><dd className="font-semibold">{formatMoney(profit.data?.owner_contributions ?? '0', currency)}</dd></div>
              <div className="flex justify-between"><dt className="text-ink">Owner withdrawals</dt><dd className="font-semibold">{formatMoney(profit.data?.owner_withdrawals ?? '0', currency)}</dd></div>
            </dl>
          </Card>
        </QueryState>
      </div>

      <QueryState query={debts} loadingLabel="Loading debt details">
        <Card title="Customer debt detail">
          <DataTable
            columns={debtColumns}
            rows={(debts.data?.rows ?? []).map((row) => ({ ...row, id: row.customer_id }))}
            caption="Customer debt detail"
            emptyMessage="No outstanding customer balances."
          />
        </Card>
      </QueryState>
      <QueryState query={inventory} loadingLabel="Loading low stock detail">
        <Card title="Low stock detail">
          <DataTable
            columns={stockColumns}
            rows={inventory.data?.low_stock_products ?? []}
            caption="Low stock products"
            emptyMessage="All products are above reorder level."
          />
        </Card>
      </QueryState>
    </div>
  )
}
