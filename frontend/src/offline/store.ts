import { offlineDb } from './db'
import { buildStockBaseline, describeStockConflict, quantityAfterSale, stockSnapshotVersion } from './stock'
import type {
  CachedBusiness,
  CachedCategory,
  CachedCustomer,
  CachedProduct,
  InventorySnapshot,
  OfflineEntityType,
  OfflineOperation,
  OfflineRecord,
  OfflineSaleItem,
  StockSnapshotBaseline,
  SyncCounts,
  SyncStatus,
} from './types'
import type { Business, Customer, Product, ProductCategory } from '../types/api'

type IdentifiedPayload = Record<string, unknown> & { idempotency_key?: string }
type SaleLine = { product?: string; quantity?: string; unit_price?: string; discount_amount?: string }

export class OfflineStockError extends Error {
  readonly code = 'offline_stock_shortage'

  constructor(message: string) {
    super(message)
    this.name = 'OfflineStockError'
  }
}

export const MAX_SYNC_ATTEMPTS = 5

function timestamp(): string {
  return new Date().toISOString()
}

function snapshotId(businessId: string, productId: string): string {
  return `${businessId}:${productId}`
}

async function pendingSaleQuantities(businessId: string): Promise<Map<string, string>> {
  const totals = new Map<string, string>()
  const operations = await offlineDb.pendingOperations.where('businessId').equals(businessId).toArray()
  for (const operation of operations) {
    if (operation.entityType !== 'sale' || operation.status === 'synced' || operation.status === 'conflict') continue
    const items = operation.payload.body?.items
    if (!Array.isArray(items)) continue
    for (const item of items as SaleLine[]) {
      const productId = String(item.product ?? '')
      if (!productId) continue
      const quantity = String(item.quantity ?? '0')
      totals.set(productId, String(Number(totals.get(productId) ?? '0') + Number(quantity)))
    }
  }
  return totals
}

export function makeId(prefix: string): string {
  const value = globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`
  return `${prefix}-${value}`
}

export async function cacheBusiness(business: Business): Promise<void> {
  await offlineDb.businesses.put({ ...business, cachedAt: timestamp() })
}

export async function getCachedBusiness(): Promise<CachedBusiness | undefined> {
  return offlineDb.businesses.orderBy('cachedAt').last()
}

export async function cacheProducts(businessId: string, products: Product[]): Promise<void> {
  const owner = businessId || products[0]?.business
  if (!owner) return
  const cachedAt = timestamp()
  const pending = await pendingSaleQuantities(owner)
  const rows: CachedProduct[] = products.map((product) => {
    const version = stockSnapshotVersion(product)
    const localStock = quantityAfterSale(product.stock_quantity, pending.get(product.id) ?? '0')
    return {
      ...product,
      businessId: owner,
      cachedAt,
      stockVersion: version,
      stockCapturedAt: cachedAt,
      localStock,
    }
  })
  const snapshots: InventorySnapshot[] = products.map((product, index) => ({
    id: snapshotId(owner, product.id),
    businessId: owner,
    productId: product.id,
    quantity: product.stock_quantity,
    version: rows[index].stockVersion,
    localQuantity: rows[index].localStock,
    capturedAt: cachedAt,
    syncedAt: cachedAt,
  }))
  await offlineDb.transaction('rw', offlineDb.products, offlineDb.inventorySnapshots, async () => {
    await offlineDb.products.where('businessId').equals(owner).delete()
    await offlineDb.inventorySnapshots.where('businessId').equals(owner).delete()
    await offlineDb.products.bulkPut(rows)
    await offlineDb.inventorySnapshots.bulkPut(snapshots)
  })
}

export async function getCachedProducts(businessId?: string): Promise<CachedProduct[]> {
  if (!businessId) return offlineDb.products.orderBy('name').toArray()
  return offlineDb.products.where('businessId').equals(businessId).toArray()
}

export async function getCachedInventorySnapshots(businessId?: string): Promise<InventorySnapshot[]> {
  if (!businessId) return offlineDb.inventorySnapshots.toArray()
  return offlineDb.inventorySnapshots.where('businessId').equals(businessId).toArray()
}

export async function findStaleStockConflict(
  businessId: string,
  baseline: StockSnapshotBaseline | null | undefined,
): Promise<string | null> {
  if (!baseline?.products.length) return null
  return describeStockConflict(baseline, await getCachedProducts(businessId))
}

export async function cacheCategories(businessId: string, categories: ProductCategory[]): Promise<void> {
  if (!businessId) return
  const cachedAt = timestamp()
  const rows: CachedCategory[] = categories.map((category) => ({
    ...category,
    businessId,
    cachedAt,
  }))
  await offlineDb.transaction('rw', offlineDb.categories, async () => {
    await offlineDb.categories.where('businessId').equals(businessId).delete()
    await offlineDb.categories.bulkPut(rows)
  })
}

export async function getCachedCategories(businessId?: string): Promise<CachedCategory[]> {
  if (!businessId) return offlineDb.categories.orderBy('name').toArray()
  return offlineDb.categories.where('businessId').equals(businessId).toArray()
}

export async function cacheCustomers(businessId: string, customers: Customer[]): Promise<void> {
  const owner = businessId || customers[0]?.business
  if (!owner) return
  const cachedAt = timestamp()
  const rows: CachedCustomer[] = customers.map((customer) => ({ ...customer, businessId: owner, cachedAt }))
  await offlineDb.transaction('rw', offlineDb.customers, async () => {
    await offlineDb.customers
      .where('businessId')
      .equals(owner)
      .filter((customer) => !customer.id.startsWith('customer-'))
      .delete()
    await offlineDb.customers.bulkPut(rows)
  })
}

export async function getCachedCustomers(businessId?: string): Promise<CachedCustomer[]> {
  if (!businessId) return offlineDb.customers.orderBy('name').toArray()
  return offlineDb.customers.where('businessId').equals(businessId).toArray()
}

export async function setSyncMetadata(key: string, value: unknown): Promise<void> {
  await offlineDb.syncMetadata.put({ key, value })
}

export async function getSyncMetadata<T>(key: string): Promise<T | undefined> {
  const row = await offlineDb.syncMetadata.get(key)
  return row?.value as T | undefined
}

export async function clearOfflineData(): Promise<void> {
  await offlineDb.transaction(
    'rw',
    [
      offlineDb.businesses,
      offlineDb.products,
      offlineDb.categories,
      offlineDb.customers,
      offlineDb.sales,
      offlineDb.saleItems,
      offlineDb.expenses,
      offlineDb.inventorySnapshots,
      offlineDb.pendingOperations,
      offlineDb.syncMetadata,
    ],
    async () => {
      await Promise.all([
        offlineDb.businesses.clear(),
        offlineDb.products.clear(),
        offlineDb.categories.clear(),
        offlineDb.customers.clear(),
        offlineDb.sales.clear(),
        offlineDb.saleItems.clear(),
        offlineDb.expenses.clear(),
        offlineDb.inventorySnapshots.clear(),
        offlineDb.pendingOperations.clear(),
        offlineDb.syncMetadata.clear(),
      ])
    },
  )
}

async function queueOperation(input: {
  businessId: string
  entityType: OfflineEntityType
  entityId: string
  payload: Record<string, unknown>
  key: string
  stockSnapshot?: StockSnapshotBaseline | null
}): Promise<OfflineOperation> {
  const createdAt = timestamp()
  const operation: OfflineOperation = {
    id: makeId('operation'),
    businessId: input.businessId,
    entityType: input.entityType,
    entityId: input.entityId,
    operation: 'create',
    idempotencyKey: input.key,
    payload: { body: input.payload },
    status: 'pending',
    attempts: 0,
    stockSnapshot: input.stockSnapshot ?? null,
    createdAt,
    updatedAt: createdAt,
    nextAttemptAt: null,
    lastError: '',
    syncedAt: null,
    serverAck: null,
  }
  const seq = await offlineDb.pendingOperations.add(operation)
  return { ...operation, seq }
}

export async function recordOfflineSale(
  businessId: string,
  payload: Record<string, unknown>,
): Promise<string> {
  const id = makeId('sale')
  const key = String((payload as IdentifiedPayload).idempotency_key ?? makeId('sale-key'))
  const body = { ...payload, idempotency_key: key, reference: String(payload.reference ?? `S-${key.slice(-8).toUpperCase()}`) }
  const createdAt = timestamp()
  const lines = (Array.isArray(payload.items) ? payload.items : []) as SaleLine[]
  const items: OfflineSaleItem[] = lines.map((line) => ({
    id: makeId('sale-item'),
    saleId: id,
    productId: String(line.product ?? ''),
    quantity: String(line.quantity ?? '0'),
    unitPrice: String(line.unit_price ?? '0'),
    lineTotal: (Number(line.quantity ?? '0') * Number(line.unit_price ?? '0') - Number(line.discount_amount ?? '0')).toFixed(2),
  }))

  const cached = await getCachedProducts(businessId)
  const byId = new Map(cached.map((product) => [product.id, product]))
  const quantities = new Map<string, string>()
  for (const line of lines) {
    const productId = String(line.product ?? '')
    if (!productId) continue
    const quantity = String(line.quantity ?? '0')
    quantities.set(productId, String(Number(quantities.get(productId) ?? '0') + Number(quantity)))
  }
  for (const [productId, quantity] of quantities) {
    const product = byId.get(productId)
    if (!product) continue
    const available = product.localStock ?? product.stock_quantity
    if (Number(quantity) > Number(available)) {
      throw new OfflineStockError(
        `Only ${available} units of ${product.name} are available on this device. Refresh stock or reduce the quantity.`,
      )
    }
  }

  const capturedAt = cached.find((product) => quantities.has(product.id))?.stockCapturedAt ?? createdAt
  const stockSnapshot = buildStockBaseline([...quantities.keys()], quantities, cached, capturedAt)
  const record: OfflineRecord = {
    id,
    businessId,
    status: 'pending',
    payload: body,
    stockSnapshot,
    createdAt,
    updatedAt: createdAt,
  }
  await offlineDb.transaction(
    'rw',
    [
      offlineDb.sales,
      offlineDb.saleItems,
      offlineDb.pendingOperations,
      offlineDb.products,
      offlineDb.inventorySnapshots,
    ],
    async () => {
      await offlineDb.sales.put(record)
      await offlineDb.saleItems.bulkPut(items)
      await queueOperation({ businessId, entityType: 'sale', entityId: id, payload: body, key, stockSnapshot })
      for (const [productId, quantity] of quantities) {
        const product = byId.get(productId)
        if (!product) continue
        const remaining = quantityAfterSale(product.localStock ?? product.stock_quantity, quantity)
        await offlineDb.products.update(productId, { localStock: remaining })
        await offlineDb.inventorySnapshots.update(snapshotId(businessId, productId), { localQuantity: remaining })
      }
    },
  )
  return id
}

export async function recordOfflineExpense(
  businessId: string,
  payload: Record<string, unknown>,
): Promise<string> {
  const id = makeId('expense')
  const key = makeId('expense-key')
  const body = { ...payload, reference: String(payload.reference ?? `E-${key.slice(-8).toUpperCase()}`) }
  const createdAt = timestamp()
  const record: OfflineRecord = { id, businessId, status: 'pending', payload: body, createdAt, updatedAt: createdAt }
  await offlineDb.transaction('rw', offlineDb.expenses, offlineDb.pendingOperations, async () => {
    await offlineDb.expenses.put(record)
    await queueOperation({ businessId, entityType: 'expense', entityId: id, payload: body, key })
  })
  return id
}

export async function recordOfflineCustomer(
  businessId: string,
  payload: Record<string, unknown>,
): Promise<string> {
  const id = makeId('customer')
  const createdAt = timestamp()
  const customer: CachedCustomer = {
    id,
    business: businessId,
    businessId,
    name: String(payload.name ?? 'Unnamed customer'),
    phone: String(payload.phone ?? ''),
    email: payload.email ? String(payload.email) : undefined,
    address: payload.address ? String(payload.address) : undefined,
    credit_limit: String(payload.credit_limit ?? '0'),
    is_active: true,
    cachedAt: createdAt,
  }
  await offlineDb.transaction('rw', offlineDb.customers, offlineDb.pendingOperations, async () => {
    await offlineDb.customers.put(customer)
    await queueOperation({ businessId, entityType: 'customer', entityId: id, payload, key: makeId('customer-key') })
  })
  return id
}

export async function listOperations(): Promise<OfflineOperation[]> {
  return offlineDb.pendingOperations.orderBy('seq').toArray()
}

export async function getOperation(id: number): Promise<OfflineOperation | undefined> {
  return offlineDb.pendingOperations.get(id)
}

export async function getSyncCounts(): Promise<SyncCounts> {
  const [pending, failed, conflicts, synced] = await Promise.all([
    offlineDb.pendingOperations.filter((operation) => operation.status === 'pending' || operation.status === 'syncing').count(),
    offlineDb.pendingOperations.where('status').equals('failed').count(),
    offlineDb.pendingOperations.where('status').equals('conflict').count(),
    offlineDb.pendingOperations.where('status').equals('synced').count(),
  ])
  return { pending, failed, conflicts, synced }
}

export async function markOperationSyncing(id: number): Promise<OfflineOperation | undefined> {
  const operation = await getOperation(id)
  if (!operation) return undefined
  const updatedAt = timestamp()
  await offlineDb.pendingOperations.update(id, {
    status: 'syncing',
    attempts: operation.attempts + 1,
    updatedAt,
  })
  return { ...operation, status: 'syncing', attempts: operation.attempts + 1, updatedAt }
}

export async function recoverStaleSyncingOperations(
  maxAttempts = MAX_SYNC_ATTEMPTS,
): Promise<number> {
  const stale = await offlineDb.pendingOperations.where('status').equals('syncing').toArray()
  if (!stale.length) return 0
  const updatedAt = timestamp()
  await offlineDb.transaction('rw', offlineDb.pendingOperations, offlineDb.sales, async () => {
    for (const operation of stale) {
      if (operation.seq === undefined) continue
      const exhausted = operation.attempts >= maxAttempts
      await offlineDb.pendingOperations.update(operation.seq, {
        status: exhausted ? 'failed' : 'pending',
        lastError: exhausted
          ? `Synchronisation was interrupted after ${operation.attempts} attempts. Review and retry.`
          : 'Recovered after an interrupted synchronisation.',
        nextAttemptAt: null,
        updatedAt,
      })
      if (operation.entityType === 'sale' && !exhausted) {
        await offlineDb.sales.update(operation.entityId, { stockConflict: false, updatedAt })
      }
    }
  })
  return stale.length
}

export async function markOperationSynced(
  id: number,
  ack: { id?: string; status?: string; syncedAt: string },
): Promise<void> {
  const operation = await getOperation(id)
  if (!operation) return
  const updatedAt = timestamp()
  await offlineDb.transaction('rw', offlineDb.pendingOperations, offlineDb.sales, offlineDb.expenses, async () => {
    await offlineDb.pendingOperations.update(id, {
      status: 'synced',
      syncedAt: ack.syncedAt,
      serverAck: ack,
      lastError: '',
      updatedAt,
    })
    if (operation.entityType === 'sale') {
      await offlineDb.sales.update(operation.entityId, {
        status: 'synced',
        serverId: ack.id ?? null,
        stockConflict: false,
        updatedAt,
      })
    }
    if (operation.entityType === 'expense') {
      await offlineDb.expenses.update(operation.entityId, { status: 'synced', serverId: ack.id ?? null, updatedAt })
    }
  })
}

export async function markOperationProblem(
  id: number,
  status: Extract<SyncStatus, 'failed' | 'conflict'>,
  error: string,
  nextAttemptAt: string | null,
): Promise<void> {
  const operation = await getOperation(id)
  const updatedAt = timestamp()
  await offlineDb.transaction('rw', offlineDb.pendingOperations, offlineDb.sales, async () => {
    await offlineDb.pendingOperations.update(id, {
      status,
      lastError: error,
      nextAttemptAt,
      updatedAt,
    })
    if (operation?.entityType === 'sale') {
      await offlineDb.sales.update(operation.entityId, { stockConflict: status === 'conflict', updatedAt })
    }
  })
}

export async function queueRetry(id: number): Promise<void> {
  const operation = await getOperation(id)
  const updatedAt = timestamp()
  await offlineDb.transaction('rw', offlineDb.pendingOperations, offlineDb.sales, async () => {
    await offlineDb.pendingOperations.update(id, {
      status: 'pending',
      attempts: 0,
      lastError: '',
      nextAttemptAt: null,
      updatedAt,
    })
    if (operation?.entityType === 'sale') {
      await offlineDb.sales.update(operation.entityId, { stockConflict: false, updatedAt })
    }
  })
}
