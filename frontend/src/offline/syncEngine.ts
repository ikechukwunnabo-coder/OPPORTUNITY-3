import { APIError, apiPost } from '../lib/apiClient'
import {
  getSyncMetadata,
  listOperations,
  markOperationProblem,
  markOperationSyncing,
  markOperationSynced,
  setSyncMetadata,
} from './store'
import type { OfflineOperation, SyncSummary } from './types'

export const SYNC_UPDATED_EVENT = 'smartbiz:sync-updated'

let inFlight: Promise<SyncSummary> | null = null
let listenersActive = false

function timestamp(): string {
  return new Date().toISOString()
}

function notify(): void {
  if (typeof window === 'undefined') return
  window.dispatchEvent(new Event(SYNC_UPDATED_EVENT))
}

function retryDelay(attempts: number): number {
  return Math.min(30_000, 1_000 * 2 ** Math.max(0, attempts - 1))
}

function temporaryFailure(error: APIError): boolean {
  return error.status === 0 || error.status === 429 || error.status >= 500
}

async function sendOperation(operation: OfflineOperation): Promise<{ id?: string; status?: string }> {
  const body = operation.payload.body
  if (operation.entityType === 'sale') return apiPost<{ id?: string; status?: string }>('sales/sales/', body)
  if (operation.entityType === 'expense') return apiPost<{ id?: string; status?: string }>('expenses/expenses/', body)
  if (operation.entityType === 'customer') return apiPost<{ id?: string; status?: string }>('customers/customers/', body)
  throw new APIError('This offline operation type cannot be synchronised.', 400, 'unsupported_operation')
}

async function recordServerAcknowledgement(
  operation: OfflineOperation,
  ack: { id?: string; status?: string; syncedAt: string },
): Promise<void> {
  try {
    await apiPost('sync/operations/', {
      business: operation.businessId,
      entity_type: operation.entityType,
      entity_id: operation.entityId,
      operation: operation.operation,
      idempotency_key: operation.idempotencyKey,
      payload: operation.payload,
      status: 'synced',
      synced_at: ack.syncedAt,
    })
  } catch (error) {
    if (error instanceof APIError && (error.status === 400 || error.status === 409)) return
  }
}

async function runSync(): Promise<SyncSummary> {
  const summary: SyncSummary = { processed: 0, synced: 0, failed: 0, conflicts: 0, skipped: 0 }
  const operations = await listOperations()
  const now = Date.now()

  for (const operation of operations) {
    if (operation.status === 'synced' || operation.status === 'conflict' || operation.status === 'syncing') {
      summary.skipped += 1
      continue
    }
    if (operation.nextAttemptAt && Date.parse(operation.nextAttemptAt) > now) {
      summary.skipped += 1
      continue
    }
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      summary.skipped += 1
      continue
    }
    if (operation.seq === undefined) {
      summary.skipped += 1
      continue
    }

    const current = await markOperationSyncing(operation.seq)
    if (!current || current.seq === undefined) {
      summary.skipped += 1
      continue
    }
    const seq = current.seq
    summary.processed += 1

    try {
      const response = await sendOperation(current)
      const ack = {
        id: response.id,
        status: response.status,
        syncedAt: timestamp(),
      }
      await markOperationSynced(seq, ack)
      await recordServerAcknowledgement(current, ack)
      summary.synced += 1
    } catch (error) {
      if (error instanceof APIError && error.status === 401) {
        await markOperationProblem(seq, 'failed', 'Your session expired. Sign in again before retrying.', null)
        summary.failed += 1
        break
      }
      const message = error instanceof Error ? error.message : 'Synchronisation failed.'
      if (error instanceof APIError && [400, 409, 422].includes(error.status)) {
        await markOperationProblem(seq, 'conflict', message, null)
        summary.conflicts += 1
        continue
      }
      const nextAttemptAt = error instanceof APIError && temporaryFailure(error)
        ? new Date(Date.now() + retryDelay(current.attempts)).toISOString()
        : null
      await markOperationProblem(seq, 'failed', message, nextAttemptAt)
      summary.failed += 1
    }
  }

  await setSyncMetadata('lastSyncAt', timestamp())
  await setSyncMetadata('lastSyncSummary', summary)
  notify()
  return summary
}

export function syncPendingOperations(): Promise<SyncSummary> {
  if (!inFlight) {
    inFlight = runSync().finally(() => {
      inFlight = null
    })
  }
  return inFlight
}

export function startSyncEngine(): () => void {
  if (listenersActive) return () => undefined
  listenersActive = true
  const run = () => {
    void syncPendingOperations().catch(() => undefined)
  }
  const onVisibilityChange = () => {
    if (document.visibilityState === 'visible') run()
  }
  window.addEventListener('online', run)
  window.addEventListener('focus', run)
  document.addEventListener('visibilitychange', onVisibilityChange)
  run()
  return () => {
    window.removeEventListener('online', run)
    window.removeEventListener('focus', run)
    document.removeEventListener('visibilitychange', onVisibilityChange)
    listenersActive = false
  }
}

export async function lastSyncAt(): Promise<string | undefined> {
  return getSyncMetadata<string>('lastSyncAt')
}
