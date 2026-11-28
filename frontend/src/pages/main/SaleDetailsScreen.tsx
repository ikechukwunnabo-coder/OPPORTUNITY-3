import { useParams } from 'react-router-dom'
import { useBusiness } from '../../api/businesses'
import { useSale, useVoidSale } from '../../api/sales'
import { QueryState } from '../../components/common'
import { DetailPage } from '../../components/screens'
import { Card, DataTable, StatusPill, useToast, type Column } from '../../components/ui'
import { formatDate, formatMoney } from '../../lib/format'
import type { Payment, SaleItem } from '../../types/api'

export function SaleDetailsScreen() {
  const { id = '' } = useParams()
  const business = useBusiness()
  const sale = useSale(id)
  const voidSale = useVoidSale()
  const toast = useToast()
  const currency = business.data?.currency ?? 'NGN'
  const data = sale.data
  const items = data?.items ?? []
  const payments = data?.payments ?? []

  const itemColumns: Column<SaleItem>[] = [
    { key: 'product_name', label: 'Product' },
    { key: 'quantity', label: 'Quantity', align: 'right' },
    { key: 'unit_price', label: 'Unit price', align: 'right', render: (row) => formatMoney(row.unit_price, currency) },
    { key: 'line_total', label: 'Line total', align: 'right', render: (row) => formatMoney(row.line_total, currency) },
  ]
  const paymentColumns: Column<Payment>[] = [
    { key: 'method', label: 'Method' },
    { key: 'payment_date', label: 'Date', render: (row) => formatDate(row.payment_date) },
    { key: 'amount', label: 'Amount', align: 'right', render: (row) => formatMoney(row.amount, currency) },
  ]

  return (
    <QueryState query={sale} loadingLabel="Loading sale">
      <DetailPage
        title="Sale details"
        description={data ? `${data.reference} recorded on ${formatDate(data.sale_date)}` : 'Sale record'}
        facts={[
          { label: 'Status', value: data ? <StatusPill variant={data.status === 'voided' ? 'error' : 'success'}>{data.status}</StatusPill> : '-' },
          { label: 'Subtotal', value: formatMoney(data?.subtotal_amount ?? '0', currency) },
          { label: 'Discount', value: formatMoney(data?.discount_amount ?? '0', currency) },
          { label: 'Tax', value: formatMoney(data?.tax_amount ?? '0', currency) },
          { label: 'Total', value: formatMoney(data?.total_amount ?? '0', currency) },
          { label: 'Paid', value: formatMoney(data?.paid_amount ?? '0', currency) },
          { label: 'Balance', value: formatMoney(data?.balance_amount ?? '0', currency) },
          { label: 'Currency', value: currency },
        ]}
        actions={
          data && data.status !== 'voided'
            ? [
                {
                  label: voidSale.isPending ? 'Voiding...' : 'Void sale',
                  variant: 'danger',
                  onClick: () => {
                    const reason = window.prompt('Why are you voiding this sale?') ?? ''
                    voidSale.mutate(
                      { id, reason },
                      {
                        onSuccess: () => toast.notify('Sale voided.'),
                        onError: () => toast.notify('We could not void this sale.'),
                      },
                    )
                  },
                },
              ]
            : []
        }
      >
        <Card title="Items">
          <DataTable columns={itemColumns} rows={items} caption="Items in this sale" emptyMessage="No items were recorded." />
        </Card>
        <Card title="Payments">
          <DataTable columns={paymentColumns} rows={payments} caption="Payments for this sale" emptyMessage="No payments were recorded." />
        </Card>
      </DetailPage>
    </QueryState>
  )
}
