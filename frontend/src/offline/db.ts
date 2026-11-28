import Dexie, { type Table } from 'dexie'
import type {
  CachedBusiness,
  CachedCategory,
  CachedCustomer,
  CachedProduct,
  InventorySnapshot,
  OfflineOperation,
  OfflineRecord,
  OfflineSaleItem,
  SyncMetadata,
} from './types'

export class OfflineDatabase extends Dexie {
  businesses!: Table<CachedBusiness, string>
  products!: Table<CachedProduct, string>
  categories!: Table<CachedCategory, string>
  customers!: Table<CachedCustomer, string>
  sales!: Table<OfflineRecord, string>
  saleItems!: Table<OfflineSaleItem, string>
  expenses!: Table<OfflineRecord, string>
  inventorySnapshots!: Table<InventorySnapshot, string>
  pendingOperations!: Table<OfflineOperation, number>
  syncMetadata!: Table<SyncMetadata, string>

  constructor() {
    super('smartbiz-offline')
    this.version(1).stores({
      businesses: 'id,name,cachedAt',
      products: 'id,businessId,sku,name,isActive,cachedAt',
      categories: 'id,businessId,name,cachedAt',
      customers: 'id,businessId,phone,name,cachedAt',
      sales: 'id,businessId,status,createdAt',
      saleItems: 'id,saleId,productId',
      expenses: 'id,businessId,status,createdAt',
      inventorySnapshots: 'id,businessId,productId,capturedAt',
      pendingOperations: '++seq,id,businessId,status,entityType,idempotencyKey,createdAt,nextAttemptAt',
      syncMetadata: 'key',
    })
  }
}

export const offlineDb = new OfflineDatabase()
