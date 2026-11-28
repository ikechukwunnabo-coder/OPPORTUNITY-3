import { beforeEach, describe, expect, it, vi } from 'vitest'
import { offlineDb } from './db'
import { recordOfflineExpense, recordOfflineSale } from './store'
import { syncPendingOperations } from './syncEngine'

function jsonResponse(status: number, body: unknown) {
  return {
    status,
    ok: status >= 200 && status < 300,
    headers: new Headers({ 'Content-Type': 'application/json' }),
    text: async () => JSON.stringify(body),
  }
}

describe('offline synchronisation engine', () => {
  beforeEach(async () => {
    await Promise.all(offlineDb.tables.map((table) => table.clear()))
    vi.stubGlobal('navigator', { onLine: true })
  })

  it('persists an offline sale and only confirms it after acknowledgement', async () => {
    const localId = await recordOfflineSale('business-1', {
      customer: '',
      items: [{ product: 'product-1', quantity: '2', unit_price: '1500.00' }],
      payments: [],
      discount_amount: '0',
      tax_amount: '0',
      currency: 'NGN',
      idempotency_key: 'offline-sale-key',
    })

    const queued = await offlineDb.pendingOperations.toArray()
    expect(queued).toHaveLength(1)
    expect(queued[0].status).toBe('pending')
    expect(queued[0].idempotencyKey).toBe('offline-sale-key')

    const fetchMock = vi.fn(async () => jsonResponse(201, { id: 'server-sale-1', status: 'completed' }))
    vi.stubGlobal('fetch', fetchMock)

    const summary = await syncPendingOperations()

    expect(summary.synced).toBe(1)
    const stored = await offlineDb.pendingOperations.get(queued[0].seq as number)
    expect(stored?.status).toBe('synced')
    expect(stored?.serverAck?.id).toBe('server-sale-1')
    const localSale = await offlineDb.sales.get(localId)
    expect(localSale?.status).toBe('synced')
    expect(localSale?.serverId).toBe('server-sale-1')
  })

  it('preserves conflicts for explicit correction', async () => {
    await recordOfflineExpense('business-1', {
      description: 'Generator fuel',
      amount: '5000.00',
      expense_date: '2026-11-28',
      payment_method: 'cash',
    })

    vi.stubGlobal('fetch', vi.fn(async () => jsonResponse(422, { amount: ['Invalid amount.'] })))

    const summary = await syncPendingOperations()

    expect(summary.conflicts).toBe(1)
    const stored = await offlineDb.pendingOperations.toArray()
    expect(stored).toHaveLength(1)
    expect(stored[0].status).toBe('conflict')
    expect(stored[0].lastError).toContain('Invalid amount.')
  })

  it('keeps temporary failures with exponential backoff', async () => {
    await recordOfflineExpense('business-1', {
      description: 'Transport',
      amount: '1200.00',
      expense_date: '2026-11-28',
      payment_method: 'cash',
    })

    vi.stubGlobal('fetch', vi.fn(async () => {
      throw new Error('network down')
    }))

    const summary = await syncPendingOperations()

    expect(summary.failed).toBe(1)
    const stored = await offlineDb.pendingOperations.toArray()
    expect(stored).toHaveLength(1)
    expect(stored[0].status).toBe('failed')
    expect(stored[0].attempts).toBe(1)
    expect(stored[0].nextAttemptAt).toBeTruthy()
  })
})
