import { beforeEach, describe, expect, it } from 'vitest'
import { offlineDb } from './db'
import {
  OfflineStockError,
  cacheProducts,
  clearOfflineData,
  getCachedInventorySnapshots,
  getCachedProducts,
  getSyncMetadata,
  listOperations,
  recordOfflineSale,
  setSyncMetadata,
} from './store'
import type { Product } from '../types/api'

function serverProduct(stock = '5.000'): Product {
  return {
    id: 'p1',
    business: 'business-1',
    category: null,
    name: 'Ankara wax print',
    sku: 'FAB-001',
    unit: 'yard',
    selling_price: '8500.00',
    cost_price: '5000.00',
    stock_quantity: stock,
    reorder_level: '2.000',
    track_inventory: true,
    is_active: true,
  }
}

describe('clearOfflineData', () => {
  beforeEach(async () => {
    await clearOfflineData()
  })

  it('clears pending operations and cached records', async () => {
    await recordOfflineSale('business-1', {
      items: [{ product: 'product-1', quantity: '1', unit_price: '100.00' }],
    })
    await setSyncMetadata('lastSync', '2026-01-01T00:00:00.000Z')
    expect((await listOperations()).length).toBe(1)
    expect(await offlineDb.sales.count()).toBe(1)

    await clearOfflineData()

    expect((await listOperations()).length).toBe(0)
    expect(await offlineDb.sales.count()).toBe(0)
    expect(await getSyncMetadata('lastSync')).toBeUndefined()
  })
})

describe('offline stock shadowing', () => {
  beforeEach(async () => {
    await Promise.all(offlineDb.tables.map((table) => table.clear()))
  })

  it('stores stock versions and freshness metadata with cached products', async () => {
    await cacheProducts('business-1', [serverProduct()])

    const products = await getCachedProducts('business-1')
    expect(products).toHaveLength(1)
    expect(products[0].stockVersion).toBe('p1:5.000:5000.00')
    expect(products[0].stockCapturedAt).toBeTruthy()
    expect(products[0].localStock).toBe('5')

    const snapshots = await getCachedInventorySnapshots('business-1')
    expect(snapshots).toHaveLength(1)
    expect(snapshots[0].version).toBe('p1:5.000:5000.00')
    expect(snapshots[0].localQuantity).toBe('5')
  })

  it('captures a stock baseline and decrements local stock for an offline sale', async () => {
    await cacheProducts('business-1', [serverProduct()])

    const id = await recordOfflineSale('business-1', {
      items: [{ product: 'p1', quantity: '2', unit_price: '8500.00' }],
    })

    const products = await getCachedProducts('business-1')
    expect(products[0].stock_quantity).toBe('5.000')
    expect(products[0].localStock).toBe('3')

    const snapshots = await getCachedInventorySnapshots('business-1')
    expect(snapshots[0].localQuantity).toBe('3')

    const sale = await offlineDb.sales.get(id)
    expect(sale?.stockSnapshot?.products).toEqual([
      { productId: 'p1', version: 'p1:5.000:5000.00', quantity: '2', name: 'Ankara wax print' },
    ])

    const operations = await listOperations()
    expect(operations).toHaveLength(1)
    expect(operations[0].seq).toBeDefined()
    expect(operations[0].stockSnapshot?.products[0].productId).toBe('p1')
  })

  it('rejects an offline sale that exceeds local shadow stock', async () => {
    await cacheProducts('business-1', [serverProduct('1.000')])

    await expect(
      recordOfflineSale('business-1', {
        items: [{ product: 'p1', quantity: '2', unit_price: '8500.00' }],
      }),
    ).rejects.toBeInstanceOf(OfflineStockError)

    expect(await listOperations()).toHaveLength(0)
  })

  it('reapplies pending reservations after products are refreshed', async () => {
    await cacheProducts('business-1', [serverProduct()])
    await recordOfflineSale('business-1', {
      items: [{ product: 'p1', quantity: '2', unit_price: '8500.00' }],
    })

    await cacheProducts('business-1', [serverProduct()])

    const products = await getCachedProducts('business-1')
    expect(products[0].localStock).toBe('3')
    expect(products[0].stock_quantity).toBe('5.000')
  })
})
