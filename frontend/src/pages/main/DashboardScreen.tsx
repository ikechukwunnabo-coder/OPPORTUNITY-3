import { useNavigate } from 'react-router-dom'
import { useBusiness } from '../../api/businesses'
import { useDashboard } from '../../api/reports'
import { QueryState } from '../../components/common'
import { Button, Card, Icon, StateBlock, StatusPill, type IconName } from '../../components/ui'
import { MetricCard } from '../../components/screens'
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
  const dash = dashboard.data

  const metrics: DashboardMetric[] = dash
    ? [
        {
          label: 'Sales today',
          value: formatMoney(dash.today_sales, currency),
          hint: "Today's completed sales",
          icon: 'sales',
          actionLabel: 'View sales',
          onAction: () => navigate('/app/sales'),
        },
        {
          label: 'Sales this month',
          value: formatMoney(dash.month_sales, currency),
          hint: 'Month-to-date completed sales',
          icon: 'check',
        },
        {
          label: 'Expenses this month',
          value: formatMoney(dash.month_expenses, currency),
          hint: 'Month-to-date operating costs',
          icon: 'expenses',
          actionLabel: 'View expenses',
          onAction: () => navigate('/app/expenses'),
        },
        {
          label: 'Gross profit',
          value: formatMoney(dash.gross_profit, currency),
          hint: 'Month-to-date profit before expenses',
          icon: 'sales',
        },
        {
          label: 'Operating profit',
          value: formatMoney(dash.operating_profit, currency),
          hint: 'Month-to-date profit after expenses',
          icon: 'check',
        },
        {
          label: 'Customer debt',
          value: formatMoney(dash.outstanding_customer_debt, currency),
          hint: 'Still to be collected',
          icon: 'alert',
          actionLabel: 'View debts',
          onAction: () => navigate('/app/customers/debts'),
        },
        {
          label: 'Inventory value',
          value: formatMoney(dash.inventory_valuation, currency),
          hint: 'Current stock valuation',
          icon: 'products',
          actionLabel: 'View products',
          onAction: () => navigate('/app/products'),
        },
        {
          label: 'Low stock items',
          value: String(dash.low_stock_count),
          hint: 'At or below reorder level',
          icon: 'inventory',
          actionLabel: 'Adjust stock',
          onAction: () => navigate('/app/inventory/adjustments'),
        },
      ]
    : []

  const shortcuts: DashboardMetric[] = dash
    ? [
        {
          label: 'Overview',
          value: formatMoney(dash.today_sales, currency),
          hint: 'Sales recorded today',
          icon: 'sales',
          actionLabel: 'Open sales',
          onAction: () => navigate('/app/sales'),
        },
        {
          label: 'Inventory',
          value: `${dash.low_stock_count} low stock`,
          hint: 'Products needing restock',
          icon: 'inventory',
          actionLabel: 'Review inventory',
          onAction: () => navigate('/app/inventory'),
        },
        {
          label: 'Customers',
          value: formatMoney(dash.outstanding_customer_debt, currency),
          hint: 'Outstanding customer debt',
          icon: 'customers',
          actionLabel: 'View customer debts',
          onAction: () => navigate('/app/customers/debts'),
        },
        {
          label: 'Reports',
          value: formatMoney(dash.operating_profit, currency),
          hint: 'Operating profit this month',
          icon: 'reports',
          actionLabel: 'Open reports',
          onAction: () => navigate('/app/reports'),
        },
      ]
    : []

  return (
    <div className="space-y-6">
      <section
        aria-labelledby="dashboard-title"
        aria-busy={dashboard.isPending}
        className="relative overflow-hidden rounded-panel border border-navy/10 bg-deep-navy px-5 py-6 text-white shadow-panel sm:px-7 sm:py-8"
      >
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div className="absolute -right-16 -top-24 h-72 w-72 rounded-full border border-gold/20" />
          <div className="absolute bottom-0 left-0 h-1 w-full bg-gold/70" />
        </div>
        <div className="relative flex flex-col gap-7 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-xl">
            <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.22em] text-accent-on-dark">
              <span aria-hidden="true" className="h-px w-8 bg-gold" />
              Today at a glance
            </p>
            <h1 id="dashboard-title" className="mt-3 text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
              Good morning
            </h1>
            <p className="mt-3 text-sm leading-6 text-white/70">
              A live view of sales, profit, stock, and money owed across your workspace.
            </p>
          </div>
          <dl className="grid grid-cols-2 gap-x-8 gap-y-5 sm:grid-cols-3 lg:min-w-[28rem]">
            <div>
              <dt className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/75">Sales today</dt>
              <dd className="numeric mt-1.5 text-xl font-bold text-white">
                {dash ? formatMoney(dash.today_sales, currency) : '—'}
              </dd>
            </div>
            <div>
              <dt className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/75">Operating profit</dt>
              <dd className="numeric mt-1.5 text-xl font-bold text-white">
                {dash ? formatMoney(dash.operating_profit, currency) : '—'}
              </dd>
            </div>
            <div className="col-span-2 sm:col-span-1">
              <dt className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/75">Money owed</dt>
              <dd className="numeric mt-1.5 text-xl font-bold text-accent-on-dark">
                {dash ? formatMoney(dash.outstanding_customer_debt, currency) : '—'}
              </dd>
            </div>
          </dl>
        </div>
        <div className="relative mt-7 flex flex-wrap gap-3">
          <Button variant="gold" onClick={() => navigate('/app/sales/new')}>
            <Icon name="plus" size={17} />
            Record a sale
          </Button>
          <Button
            variant="ghost"
            onClick={() => navigate('/app/reports')}
            className="text-white hover:bg-white/10 focus-visible:ring-white focus-visible:ring-offset-deep-navy"
          >
            Open reports
            <Icon name="arrowRight" size={16} />
          </Button>
        </div>
      </section>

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
            <Card key={shortcut.label} className="h-full border-t-2 border-t-gold/50">
              <div className="flex h-full flex-col justify-between gap-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-navy/80">{shortcut.label}</p>
                    <p className="numeric mt-2 text-xl font-bold leading-tight text-deep-navy">{shortcut.value}</p>
                    <p className="mt-1 text-xs leading-5 text-ink">{shortcut.hint}</p>
                  </div>
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-gold/15 text-navy">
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
          {dash?.recent_transactions.length ? (
            <ul className="divide-y divide-line">
              {dash.recent_transactions.map((transaction) => (
                <li key={`${transaction.type}-${transaction.id}`} className="flex items-center justify-between gap-4 py-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <span aria-hidden="true" className="h-8 w-0.5 shrink-0 rounded-full bg-gold/70" />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-bold text-deep-navy">{transactionLabel(transaction)}</p>
                        <StatusPill variant={transaction.status === 'voided' ? 'error' : 'neutral'}>
                          {transaction.status === 'voided' ? 'Voided' : transaction.type}
                        </StatusPill>
                      </div>
                      <p className="truncate text-xs text-ink">{transaction.description || transaction.reference || '-'}</p>
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="numeric text-sm font-bold text-deep-navy">{formatMoney(transaction.amount, currency)}</p>
                    <p className="numeric text-xs text-ink">{formatDateTime(transaction.date)}</p>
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
