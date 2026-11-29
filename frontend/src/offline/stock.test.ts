import { describe, expect, it } from 'vitest'
import {
  buildStockBaseline,
  describeStockConflict,
  isStockSnapshotStale,
  quantityAfterSale,
  STALE_STOCK_AFTER_MS,
  stockSnapshotVersion,
} from './stock'
import type { CachedProduct } from './types'

const capturedAt = '2026-11-29T00:00:00.000Z'

function product(id: string, quantity: string, version = 'v1'): CachedProduct {
  return {
    id,
    business: 'business-1',
    businessId: 'business-1',
    category: null,
    name: `Product ${id}`,
    sku: id,
    unit: 'each',
    selling_price: '100.00',
    cost_price: '50.00',
    stock_quantity: quantity,
    reorder_level: '1',
    track_inventory: true,
    is_active: true,
    cachedAt: capturedAt,
    stockVersion: version,
    stockCapturedAt: capturedAt,
  }
}

describe('offline stock snapshots', () => {
  it('derives a deterministic version from server stock fields', () => {
    expect(stockSnapshotVersion({ id: 'p1', stock_quantity: '5.000', cost_price: '2.00' })).toBe('p1:5.000:2.00')
    expect(
      stockSnapshotVersion({ id: 'p1', stock_quantity: '5.000', cost_price: '2.00', updated_at: '2026-11-28' }),
    ).toBe('p1:2026-11-28')
  })

  it('applies a local stock shadow without going negative', () => {
    expect(quantityAfterSale('5', '2')).toBe('3')
    expect(quantityAfterSale('1', '2')).toBe('0')
  })

  it('detects stale snapshots using an explicit clock', () => {
    const now = Date.parse(capturedAt)
    expect(isStockSnapshotStale(capturedAt, now + STALE_STOCK_AFTER_MS)).toBe(false)
    expect(isStockSnapshotStale(capturedAt, now + STALE_STOCK_AFTER_MS + 1)).toBe(true)
  })

  it('keeps a sale authoritative only while captured stock versions match', () => {
    const baseline = buildStockBaseline(['p1'], new Map([['p1', '2']]), [product('p1', '5')], capturedAt)

    expect(describeStockConflict(baseline, [product('p1', '5')])).toBeNull()
    expect(describeStockConflict(baseline, [product('p1', '5', 'v2')])).toContain('Stock changed while this sale was offline')
    expect(describeStockConflict(baseline, [])).toContain('Product p1')
  })
})
