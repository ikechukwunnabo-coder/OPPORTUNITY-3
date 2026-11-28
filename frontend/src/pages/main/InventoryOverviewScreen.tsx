import { useNavigate } from 'react-router-dom'
import { useBusiness } from '../../api/businesses'
import { useInventoryMovements, useLowStock } from '../../api/inventory'
import { useProducts } from '../../api/products'
import { QueryState } from '../../components/common'
import { PageHeader } from '../../components/screens'
import { Button, Card, DataTable, StatusPill, type Column } from '../../components/ui'
import { formatDate, formatMoney } from '../../lib/format'
import type { InventoryMovement, Product } from '../../types/api'

export function InventoryOverviewScreen() {
  const navigate = useNavigate()
  const business = useBusiness()
  const products = useProducts({ page_size: 50 })
  const lowStock = useLowStock()
  const movements = useInventoryMovements({ page_size: 20 })
  const currency = business.data?.currency ?? 'NGN'

  const productColumns: Column<Product>[] = [
    { key: 'name', label: 'Product' },
    { key: 'sku', label: 'SKU' },
    { key: 'stock_quantity', label: 'On hand', align: 'right' },
    { key: 'reorder_level', label: 'Reorder at', align: 'right' },
    {
      key: 'is_active',
      label: 'Status',
      render: (row) =>
        Number(row.stock_quantity) <= Number(row.reorder_level) ? (
          <StatusPill variant="warning">Low stock</StatusPill>
        ) : (
          <StatusPill variant="success">Healthy</StatusPill>
        ),
    },
  ]
  const movementColumns: Column<InventoryMovement>[] = [
    { key: 'movement_type', label: 'Type' },
    { key: 'reference', label: 'Reference' },
    { key: 'movement_date', label: 'Date', render: (row) => formatDate(row.movement_date) },
    { key: 'quantity', label: 'Quantity', align: 'right' },
    { key: 'unit_cost', label: 'Unit cost', align: 'right', render: (row) => formatMoney(row.unit_cost, currency) },
  ]

  return (
    <div className="space-y-5">
      <PageHeader
        title="Inventory overview"
        description="Current stock levels and the movement history behind them."
      />
      <div className="flex justify-end">
        <Button onClick={() => navigate('/app/inventory/opening')}>Record opening stock</Button>
      </div>
      <QueryState query={products} loadingLabel="Loading stock levels">
        <Card title="Stock by product" description="Live quantities from your product catalogue">
          <DataTable
            columns={productColumns}
            rows={products.data?.results ?? []}
            caption="Current stock levels"
            emptyMessage="No products have been added yet."
          />
        </Card>
      </QueryState>
      <div className="grid gap-4 lg:grid-cols-2">
        <QueryState query={lowStock} loadingLabel="Loading low stock products">
          <Card title="Low stock" description="Products at or below their reorder level">
            <p className="text-2xl font-bold text-deep-navy">{lowStock.data?.length ?? 0}</p>
            <p className="mt-1 text-sm text-ink">Products need attention.</p>
          </Card>
        </QueryState>
        <QueryState query={business} loadingLabel="Loading business settings">
          <Card title="Workspace currency" description="Used for stock valuation">
            <p className="text-2xl font-bold text-deep-navy">{business.data?.currency ?? 'NGN'}</p>
            <p className="mt-1 text-sm text-ink">{business.data?.name ?? 'Business details unavailable'}</p>
          </Card>
        </QueryState>
      </div>
      <QueryState query={movements} loadingLabel="Loading stock movements">
        <Card title="Recent movements" description="Sales, purchases, adjustments, and opening stock">
          <DataTable
            columns={movementColumns}
            rows={movements.data?.results ?? []}
            caption="Inventory movements"
            emptyMessage="No stock movements have been recorded."
          />
        </Card>
      </QueryState>
    </div>
  )
}
