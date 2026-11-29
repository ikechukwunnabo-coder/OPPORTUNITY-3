import { useEffect, useState } from 'react'
import { useBusiness } from '../../api/businesses'
import { useProducts } from '../../api/products'
import { OfflineStockNotice, PaginationControls, QueryState } from '../../components/common'
import { ListPage } from '../../components/screens'
import { Input, StatusPill, type Column } from '../../components/ui'
import { formatMoney } from '../../lib/format'
import { useOfflineSync } from '../../offline/offlineContext'
import { isStockSnapshotStale } from '../../offline/stock'
import { getCachedProducts } from '../../offline/store'
import type { CachedProduct } from '../../offline/types'
import type { Product } from '../../types/api'

const pageSize = 20

export function ProductListScreen() {
  const business = useBusiness()
  const { isOnline } = useOfflineSync()
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [cachedProducts, setCachedProducts] = useState<CachedProduct[]>([])
  const products = useProducts({ page, page_size: pageSize, search, ordering: 'name' })
  const currency = business.data?.currency ?? 'NGN'
  const lastCapturedAt = cachedProducts.map((product) => product.stockCapturedAt).filter(Boolean).sort()[0]
  const stockIsStale = !isOnline && cachedProducts.length > 0 && isStockSnapshotStale(lastCapturedAt ?? '')

  useEffect(() => {
    if (isOnline) return
    void getCachedProducts(business.data?.id).then(setCachedProducts)
  }, [business.data?.id, isOnline])

  const columns: Column<Product>[] = [
    { key: 'name', label: 'Product' },
    { key: 'sku', label: 'SKU' },
    { key: 'selling_price', label: 'Price', align: 'right', render: (row) => formatMoney(row.selling_price, currency) },
    {
      key: 'stock_quantity',
      label: 'Stock',
      align: 'right',
      render: (row) =>
        'localStock' in row && typeof row.localStock === 'string' ? row.localStock : row.stock_quantity,
    },
    {
      key: 'is_active',
      label: 'Status',
      render: (row) => <StatusPill variant={row.is_active ? 'success' : 'neutral'}>{row.is_active ? 'Active' : 'Inactive'}</StatusPill>,
    },
  ]

  const offlineRows = cachedProducts.filter((product) => {
    if (!search) return true
    const term = search.toLowerCase()
    return [product.name, product.sku, product.barcode ?? ''].some((value) => value.toLowerCase().includes(term))
  })

  const listPage = (rows: Product[], count: number) => (
    <ListPage
      title="Products"
      description={
        isOnline
          ? 'Manage your catalogue, prices, and stock levels.'
          : 'Previously synchronised products and locally reserved stock are available offline.'
      }
      columns={columns}
      rows={rows}
      caption="Product catalogue"
      sourceLabel={isOnline ? 'Live' : 'Offline cache'}
      emptyMessage="No products found. Add a product to start selling."
      action={
        isOnline
          ? { label: 'Add product', to: '/app/products/new' }
          : { label: 'Add product', disabled: true, disabledReason: 'Adding products requires a connection.' }
      }
      pagination={<PaginationControls page={page} count={count} pageSize={pageSize} onPageChange={setPage} />}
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
  )

  if (!isOnline) {
    return (
      <div className="space-y-5">
        <OfflineStockNotice stale={stockIsStale} lastCapturedAt={lastCapturedAt} />
        {listPage(offlineRows, offlineRows.length)}
      </div>
    )
  }

  return (
    <QueryState query={products} loadingLabel="Loading products">
      {listPage(products.data?.results ?? [], products.data?.count ?? 0)}
    </QueryState>
  )
}
