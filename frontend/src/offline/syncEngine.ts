import { APIError, apiPost } from '../lib/apiClient'
import {
  MAX_SYNC_ATTEMPTS,
  findStaleStockConflict,
  getSyncMetadata,
  listOperations,
  markOperationProblem,
  markOperationSyncing,
  markOperationSynced,
  recoverStaleSyncingOperations,
  setSyncMetadata,
} from './store'
import type { OfflineOperation, SyncSummary } from './types'

export const SYNC_UPDATED_EVENT = 'smartbiz:sync-updated'

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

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

function canonicalEntityId(responseId: string | undefined, fallbackId: string): string {
  return responseId && UUID_PATTERN.test(responseId) ? responseId : fallbackId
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
  entityId: string,
  ack: { id?: string; status?: string; syncedAt: string },
): Promise<void> {
  await apiPost('sync/operations/', {
    business: operation.businessId,
    entity_type: operation.entityType,
    entity_id: entityId,
    operation: operation.operation,
    idempotency_key: operation.idempotencyKey,
    payload: operation.payload,
    status: 'synced',
    synced_at: ack.syncedAt,
  })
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
    if (operation.attempts >= MAX_SYNC_ATTEMPTS) {
      await markOperationProblem(
        operation.seq,
        'failed',
        `Synchronisation was retried ${operation.attempts} times. Review and retry.`,
        null,
      )
      summary.failed += 1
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
      if (current.entityType === 'sale' && current.stockSnapshot?.products.length) {
        const conflict = await findStaleStockConflict(current.businessId, current.stockSnapshot)
        if (conflict) {
          await markOperationProblem(seq, 'conflict', conflict, null)
          summary.conflicts += 1
          continue
        }
      }
      const response = await sendOperation(current)
      const entityId = canonicalEntityId(response.id, current.entityId)
      const ack = {
        id: entityId,
        status: response.status,
        syncedAt: timestamp(),
      }
      await recordServerAcknowledgement(current, entityId, ack)
      await markOperationSynced(seq, ack)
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
  const recoverAndRun = () => {
    void recoverStaleSyncingOperations().catch(() => 0).then(run)
  }
  const onVisibilityChange = () => {
    if (document.visibilityState === 'visible') run()
  }
  window.addEventListener('online', run)
  window.addEventListener('focus', run)
  document.addEventListener('visibilitychange', onVisibilityChange)
  recoverAndRun()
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
