import type { Product } from '../types/api'
import type { CachedProduct, StockSnapshotBaseline, StockSnapshotEntry } from './types'

export const STALE_STOCK_AFTER_MS = 24 * 60 * 60 * 1000

type VersionedProduct = Pick<Product, 'id' | 'stock_quantity' | 'cost_price'> & { updated_at?: string }

function asNumber(value: string): number {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : 0
}

export function quantityAfterSale(current: string, quantity: string): string {
  const remaining = Math.max(0, asNumber(current) - asNumber(quantity))
  return String(Number(remaining.toFixed(3)))
}

export function stockSnapshotVersion(product: VersionedProduct): string {
  const revision = product.updated_at
  return revision
    ? `${product.id}:${revision}`
    : `${product.id}:${product.stock_quantity}:${product.cost_price}`
}

export function isStockSnapshotStale(
  capturedAt: string,
  now: number = Date.now(),
  maxAgeMs: number = STALE_STOCK_AFTER_MS,
): boolean {
  const captured = Date.parse(capturedAt)
  return Number.isNaN(captured) || now - captured > maxAgeMs
}

export function buildStockBaseline(
  productIds: string[],
  quantities: Map<string, string>,
  products: CachedProduct[],
  capturedAt: string,
): StockSnapshotBaseline {
  const byId = new Map(products.map((product) => [product.id, product]))
  const entries: StockSnapshotEntry[] = []
  for (const productId of productIds) {
    const product = byId.get(productId)
    if (!product) continue
    entries.push({
      productId,
      version: product.stockVersion,
      quantity: quantities.get(productId) ?? '0',
      name: product.name,
    })
  }
  return { capturedAt, products: entries }
}

export function describeStockConflict(
  baseline: StockSnapshotBaseline | null | undefined,
  currentProducts: CachedProduct[],
): string | null {
  if (!baseline?.products.length) return null
  const byId = new Map(currentProducts.map((product) => [product.id, product]))
  const stale = baseline.products.filter((entry) => {
    const current = byId.get(entry.productId)
    return !current || current.stockVersion !== entry.version
  })
  if (stale.length === 0) return null
  const names = stale.map((entry) => entry.name || entry.productId).join(', ')
  return `Stock changed while this sale was offline (${names}). Refresh products and record the sale again.`
}
