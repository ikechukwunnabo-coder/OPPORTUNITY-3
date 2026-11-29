import type { Business, Customer, Product, ProductCategory } from '../types/api'

export type SyncStatus = 'pending' | 'syncing' | 'synced' | 'failed' | 'conflict'

export type OfflineEntityType = 'sale' | 'expense' | 'customer'

export type OperationPayload = {
  body: Record<string, unknown>
}

export type StockSnapshotEntry = {
  productId: string
  version: string
  quantity: string
  name?: string
}

export type StockSnapshotBaseline = {
  capturedAt: string
  products: StockSnapshotEntry[]
}

export type CachedBusiness = Business & { cachedAt: string }
export type CachedProduct = Product & {
  businessId: string
  cachedAt: string
  stockVersion: string
  stockCapturedAt: string
  localStock?: string
}
export type CachedCategory = ProductCategory & { businessId: string; cachedAt: string }
export type CachedCustomer = Customer & { businessId: string; cachedAt: string }

export type OfflineRecord<T = Record<string, unknown>> = {
  id: string
  businessId: string
  status: SyncStatus
  payload: T
  serverId?: string | null
  stockSnapshot?: StockSnapshotBaseline | null
  stockConflict?: boolean
  createdAt: string
  updatedAt: string
}

export type OfflineSaleItem = {
  id: string
  saleId: string
  productId: string
  quantity: string
  unitPrice: string
  lineTotal: string
}

export type InventorySnapshot = {
  id: string
  businessId: string
  productId: string
  quantity: string
  version: string
  localQuantity?: string
  capturedAt: string
  syncedAt?: string | null
}

export type OfflineOperation = {
  seq?: number
  id: string
  businessId: string
  entityType: OfflineEntityType
  entityId: string
  operation: 'create'
  idempotencyKey: string
  payload: OperationPayload
  status: SyncStatus
  attempts: number
  stockSnapshot?: StockSnapshotBaseline | null
  createdAt: string
  updatedAt: string
  nextAttemptAt?: string | null
  lastError?: string
  syncedAt?: string | null
  serverAck?: {
    id?: string
    status?: string
    syncedAt: string
  } | null
}

export type SyncMetadata = {
  key: string
  value: unknown
}

export type SyncCounts = {
  pending: number
  failed: number
  conflicts: number
  synced: number
}

export type SyncSummary = {
  processed: number
  synced: number
  failed: number
  conflicts: number
  skipped: number
}
