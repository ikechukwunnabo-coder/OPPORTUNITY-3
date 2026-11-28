import { useState } from 'react'
import { useBusiness } from '../../api/businesses'
import { useProducts } from '../../api/products'
import { PaginationControls, QueryState } from '../../components/common'
import { ListPage } from '../../components/screens'
import { Input, StatusPill, type Column } from '../../components/ui'
import { formatMoney } from '../../lib/format'
import type { Product } from '../../types/api'

const pageSize = 20

export function ProductListScreen() {
  const business = useBusiness()
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const products = useProducts({ page, page_size: pageSize, search, ordering: 'name' })
  const currency = business.data?.currency ?? 'NGN'
  const rows = products.data?.results ?? []

  const columns: Column<Product>[] = [
    { key: 'name', label: 'Product' },
    { key: 'sku', label: 'SKU' },
    { key: 'selling_price', label: 'Price', align: 'right', render: (row) => formatMoney(row.selling_price, currency) },
    { key: 'stock_quantity', label: 'Stock', align: 'right' },
    {
      key: 'is_active',
      label: 'Status',
      render: (row) => <StatusPill variant={row.is_active ? 'success' : 'neutral'}>{row.is_active ? 'Active' : 'Inactive'}</StatusPill>,
    },
  ]

  return (
    <QueryState query={products} loadingLabel="Loading products">
      <ListPage
        title="Products"
        description="Manage your catalogue, prices, and stock levels."
        columns={columns}
        rows={rows}
        caption="Product catalogue"
        emptyMessage="No products found. Add a product to start selling."
        action={{ label: 'Add product', to: '/app/products/new' }}
        pagination={
          <PaginationControls
            page={page}
            count={products.data?.count ?? 0}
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
          placeholder="Search by name, SKU, or barcode"
          aria-label="Search products"
        />
      </ListPage>
    </QueryState>
  )
}
