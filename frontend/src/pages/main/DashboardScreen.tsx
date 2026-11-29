import { useNavigate } from 'react-router-dom'
import { useBusiness } from '../../api/businesses'
import { useDashboard } from '../../api/reports'
import { QueryState } from '../../components/common'
import { Button, Card, Icon, StateBlock, type IconName } from '../../components/ui'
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
  if (transaction.type === 'expense') return 'Expense'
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

  const shortcuts: DashboardMetric[] = dashboard.data
    ? [
        {
          label: 'Overview',
          value: formatMoney(dashboard.data.today_sales, currency),
          hint: 'Sales recorded today',
          icon: 'sales',
          actionLabel: 'Open sales',
          onAction: () => navigate('/app/sales'),
        },
        {
          label: 'Inventory',
          value: `${dashboard.data.low_stock_count} low stock`,
          hint: 'Products needing restock',
          icon: 'inventory',
          actionLabel: 'Review inventory',
          onAction: () => navigate('/app/inventory'),
        },
        {
          label: 'Customers',
          value: formatMoney(dashboard.data.outstanding_customer_debt, currency),
          hint: 'Outstanding customer debt',
          icon: 'customers',
          actionLabel: 'View customer debts',
          onAction: () => navigate('/app/customers/debts'),
        },
        {
          label: 'Reports',
          value: formatMoney(dashboard.data.operating_profit, currency),
          hint: 'Operating profit this month',
          icon: 'reports',
          actionLabel: 'Open reports',
          onAction: () => navigate('/app/reports'),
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
            className="inline-flex min-h-11 items-center px-1 text-sm font-semibold text-navy underline"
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

      <QueryState query={dashboard} loadingLabel="Loading workspace shortcuts">
        <section aria-label="Workspace shortcuts" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {shortcuts.map((shortcut) => (
            <Card key={shortcut.label} className="h-full">
              <div className="flex h-full flex-col justify-between gap-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-ink">{shortcut.label}</p>
                    <p className="mt-2 text-xl font-bold text-deep-navy">{shortcut.value}</p>
                    <p className="mt-1 text-xs text-ink">{shortcut.hint}</p>
                  </div>
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-navy/10 text-navy">
                    <Icon name={shortcut.icon} size={19} />
                  </span>
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={shortcut.onAction}
                  aria-label={`${shortcut.actionLabel} from dashboard`}
                >
                  {shortcut.actionLabel}
                  <Icon name="arrowRight" size={15} />
                </Button>
              </div>
            </Card>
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
                    <p className="text-xs text-ink">{transaction.description || transaction.reference || '-'}</p>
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
