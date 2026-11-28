import { useNavigate } from 'react-router-dom'
import { useBusiness } from '../../api/businesses'
import { useDashboard } from '../../api/reports'
import { QueryState } from '../../components/common'
import { Card, StateBlock, type IconName } from '../../components/ui'
import { MetricCard, PageHeader } from '../../components/screens'
import { formatDateTime, formatMoney } from '../../lib/format'
import type { RecentTransaction } from '../../types/api'

type DashboardMetric = {
  label: string
  value: string
  hint: string
  icon: IconName
  actionLabel?: string
  onAction?: () => void
}

function transactionLabel(transaction: RecentTransaction): string {
  if (transaction.type === 'sale') return transaction.status === 'voided' ? 'Voided sale' : 'Sale'
  if (transaction.payment_type === 'sale_refund') return 'Refund'
  return 'Payment'
}

export function DashboardScreen() {
  const navigate = useNavigate()
  const business = useBusiness()
  const dashboard = useDashboard()
  const currency = business.data?.currency ?? 'NGN'
  const metrics: DashboardMetric[] = dashboard.data
    ? [
        {
          label: 'Sales today',
          value: formatMoney(dashboard.data.today_sales, currency),
          hint: "Today's completed sales",
          icon: 'sales',
          actionLabel: 'View sales',
          onAction: () => navigate('/app/sales'),
        },
        {
          label: 'Sales this month',
          value: formatMoney(dashboard.data.month_sales, currency),
          hint: 'Month-to-date completed sales',
          icon: 'check',
        },
        {
          label: 'Expenses this month',
          value: formatMoney(dashboard.data.month_expenses, currency),
          hint: 'Month-to-date operating costs',
          icon: 'expenses',
          actionLabel: 'View expenses',
          onAction: () => navigate('/app/expenses'),
        },
        {
          label: 'Gross profit',
          value: formatMoney(dashboard.data.gross_profit, currency),
          hint: 'Month-to-date profit before expenses',
          icon: 'sales',
        },
        {
          label: 'Operating profit',
          value: formatMoney(dashboard.data.operating_profit, currency),
          hint: 'Month-to-date profit after expenses',
          icon: 'check',
        },
        {
          label: 'Customer debt',
          value: formatMoney(dashboard.data.outstanding_customer_debt, currency),
          hint: 'Still to be collected',
          icon: 'alert',
          actionLabel: 'View debts',
          onAction: () => navigate('/app/customers/debts'),
        },
        {
          label: 'Inventory value',
          value: formatMoney(dashboard.data.inventory_valuation, currency),
          hint: 'Current stock valuation',
          icon: 'products',
          actionLabel: 'View products',
          onAction: () => navigate('/app/products'),
        },
        {
          label: 'Low stock items',
          value: String(dashboard.data.low_stock_count),
          hint: 'At or below reorder level',
          icon: 'inventory',
          actionLabel: 'Adjust stock',
          onAction: () => navigate('/app/inventory/adjustments'),
        },
      ]
    : []

  return (
    <div className="space-y-5">
      <PageHeader
        title="Good morning"
        description="A live view of sales, profit, stock, and money owed across your workspace."
        actions={
          <button
            type="button"
            onClick={() => navigate('/app/reports')}
            className="text-sm font-semibold text-navy underline"
          >
            Open reports
          </button>
        }
      />

      <QueryState query={dashboard} loadingLabel="Loading dashboard metrics">
        <section aria-label="Business metrics" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {metrics.map((metric) => (
            <MetricCard
              key={metric.label}
              label={metric.label}
              value={metric.value}
              hint={metric.hint}
              icon={metric.icon}
              actionLabel={metric.actionLabel}
              onAction={metric.onAction}
            />
          ))}
        </section>
      </QueryState>

      <QueryState query={dashboard} loadingLabel="Loading recent transactions">
        <Card title="Recent activity" description="Latest sales and payments across your workspace.">
          {dashboard.data?.recent_transactions.length ? (
            <ul className="divide-y divide-line">
              {dashboard.data.recent_transactions.map((transaction) => (
                <li
                  key={`${transaction.type}-${transaction.id}`}
                  className="flex items-center justify-between gap-4 py-3"
                >
                  <div>
                    <p className="text-sm font-semibold text-deep-navy">{transactionLabel(transaction)}</p>
                    <p className="text-xs text-ink">{transaction.reference || '-'}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold text-deep-navy">{formatMoney(transaction.amount, currency)}</p>
                    <p className="text-xs text-ink">{formatDateTime(transaction.date)}</p>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <StateBlock
              variant="empty"
              title="No recent activity"
              description="Sales and payments will appear here as they are recorded."
              compact
            />
          )}
        </Card>
      </QueryState>
    </div>
  )
}
