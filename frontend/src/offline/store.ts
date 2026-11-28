import { offlineDb } from './db'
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
  SyncCounts,
  SyncStatus,
} from './types'
import type { Business, Customer, Product, ProductCategory } from '../types/api'

type IdentifiedPayload = Record<string, unknown> & { idempotency_key?: string }
type SaleLine = { product?: string; quantity?: string; unit_price?: string; discount_amount?: string }

function timestamp(): string {
  return new Date().toISOString()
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
  const rows: CachedProduct[] = products.map((product) => ({
    ...product,
    businessId: owner,
    cachedAt,
  }))
  const snapshots: InventorySnapshot[] = products.map((product) => ({
    id: `${owner}:${product.id}`,
    businessId: owner,
    productId: product.id,
    quantity: product.stock_quantity,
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

async function queueOperation(input: {
  businessId: string
  entityType: OfflineEntityType
  entityId: string
  payload: Record<string, unknown>
  key: string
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
    createdAt,
    updatedAt: createdAt,
    nextAttemptAt: null,
    lastError: '',
    syncedAt: null,
    serverAck: null,
  }
  await offlineDb.pendingOperations.add(operation)
  return operation
}

export async function recordOfflineSale(
  businessId: string,
  payload: Record<string, unknown>,
): Promise<string> {
  const id = makeId('sale')
  const key = String((payload as IdentifiedPayload).idempotency_key ?? makeId('sale-key'))
  const body = { ...payload, idempotency_key: key, reference: String(payload.reference ?? `S-${key.slice(-8).toUpperCase()}`) }
  const createdAt = timestamp()
  const record: OfflineRecord = { id, businessId, status: 'pending', payload: body, createdAt, updatedAt: createdAt }
  const lines = (Array.isArray(payload.items) ? payload.items : []) as SaleLine[]
  const items: OfflineSaleItem[] = lines.map((line) => ({
    id: makeId('sale-item'),
    saleId: id,
    productId: String(line.product ?? ''),
    quantity: String(line.quantity ?? '0'),
    unitPrice: String(line.unit_price ?? '0'),
    lineTotal: (Number(line.quantity ?? '0') * Number(line.unit_price ?? '0') - Number(line.discount_amount ?? '0')).toFixed(2),
  }))
  await offlineDb.transaction('rw', offlineDb.sales, offlineDb.saleItems, offlineDb.pendingOperations, async () => {
    await offlineDb.sales.put(record)
    await offlineDb.saleItems.bulkPut(items)
    await queueOperation({ businessId, entityType: 'sale', entityId: id, payload: body, key })
  })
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
      await offlineDb.sales.update(operation.entityId, { status: 'synced', serverId: ack.id ?? null, updatedAt })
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
  await offlineDb.pendingOperations.update(id, {
    status,
    lastError: error,
    nextAttemptAt,
    updatedAt: timestamp(),
  })
}

export async function queueRetry(id: number): Promise<void> {
  await offlineDb.pendingOperations.update(id, {
    status: 'pending',
    nextAttemptAt: null,
    updatedAt: timestamp(),
  })
}
