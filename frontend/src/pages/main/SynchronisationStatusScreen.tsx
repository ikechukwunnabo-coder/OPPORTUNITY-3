import { useEffect, useState } from 'react'
import { Button, Card, Icon, StateBlock, StatusPill } from '../../components/ui'
import { PageHeader } from '../../components/screens'
import { useOfflineSync } from '../../offline/offlineContext'
import { listOperations, queueRetry } from '../../offline/store'
import { SYNC_UPDATED_EVENT } from '../../offline/syncEngine'
import type { OfflineOperation, SyncStatus } from '../../offline/types'

function variantFor(status: SyncStatus): 'neutral' | 'success' | 'warning' | 'error' {
  if (status === 'synced') return 'success'
  if (status === 'failed' || status === 'conflict') return 'error'
  if (status === 'syncing') return 'warning'
  return 'neutral'
}

function formatDate(value?: string | null): string {
  if (!value) return 'Not yet'
  return new Date(value).toLocaleString()
}

export function SynchronisationStatusScreen() {
  const { counts, isOnline, isSyncing, lastResult, lastSyncedAt, syncNow } = useOfflineSync()
  const [operations, setOperations] = useState<OfflineOperation[]>([])

  useEffect(() => {
    let active = true
    const load = () => {
      void listOperations().then((rows) => {
        if (active) setOperations(rows)
      })
    }
    load()
    window.addEventListener(SYNC_UPDATED_EVENT, load)
    return () => {
      active = false
      window.removeEventListener(SYNC_UPDATED_EVENT, load)
    }
  }, [])

  const retry = async (operation: OfflineOperation) => {
    if (operation.seq === undefined) return
    await queueRetry(operation.seq)
    setOperations(await listOperations())
    await syncNow()
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Synchronisation status"
        description="Review offline records, retry queued work, and resolve conflicts before they reach the server."
        actions={
          <Button onClick={() => void syncNow()} loading={isSyncing} disabled={!isOnline} variant="secondary">
            <Icon name="sync" size={16} />
            Sync now
          </Button>
        }
      />

      {counts.conflicts > 0 ? (
        <StateBlock
          variant="error"
          title="Conflicts need correction"
          description="Stale-stock sales are never posted as authoritative. Refresh products, correct the sale on this device, then retry."
          compact
        />
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Network', value: isOnline ? 'Online' : 'Offline', pill: isOnline ? 'success' : 'error' },
          { label: 'Pending', value: counts.pending, pill: counts.pending ? 'warning' : 'neutral' },
          { label: 'Failed', value: counts.failed, pill: counts.failed ? 'error' : 'neutral' },
          { label: 'Conflicts', value: counts.conflicts, pill: counts.conflicts ? 'error' : 'neutral' },
        ].map((item) => (
          <Card key={item.label}>
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-semibold text-ink">{item.label}</p>
              <StatusPill variant={item.pill as 'success' | 'error' | 'warning' | 'neutral'}>{item.value}</StatusPill>
            </div>
          </Card>
        ))}
      </div>

      <Card
        title="Sync engine"
        description={`Last sync attempt: ${formatDate(lastSyncedAt)}. Synced records: ${counts.synced}.`}
      >
        <div className="grid gap-3 text-sm text-ink sm:grid-cols-3">
          <p>Processed: {lastResult?.processed ?? 0}</p>
          <p>Confirmed: {lastResult?.synced ?? 0}</p>
          <p>Skipped: {lastResult?.skipped ?? 0}</p>
        </div>
        <p className="mt-3 text-xs text-ink">
          Records stay on this device until the server confirms them. Nothing unsynchronised is deleted automatically.
        </p>
      </Card>

      {operations.length === 0 ? (
        <StateBlock
          variant="empty"
          title="No queued operations"
          description="Sales, expenses and customers recorded online are confirmed directly. Offline records appear here until synchronised."
        />
      ) : (
        <Card title="Local operation queue" description="Ordered by creation time so dependent records replay correctly.">
          <div className="space-y-3">
            {operations.map((operation) => (
              <div key={operation.id} className="rounded-lg border border-line bg-ivory/60 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold capitalize text-deep-navy">
                      {operation.operation} {operation.entityType}
                    </p>
                    <p className="text-xs text-ink">Key: {operation.idempotencyKey}</p>
                  </div>
                  <StatusPill variant={variantFor(operation.status)}>{operation.status}</StatusPill>
                </div>
                <div className="mt-2 grid gap-2 text-xs text-ink sm:grid-cols-3">
                  <p>Attempts: {operation.attempts}</p>
                  <p>Created: {formatDate(operation.createdAt)}</p>
                  <p>Next retry: {formatDate(operation.nextAttemptAt)}</p>
                  {operation.stockSnapshot?.products.length ? (
                    <p>Stock snapshot: {formatDate(operation.stockSnapshot.capturedAt)}</p>
                  ) : null}
                </div>
                {operation.lastError ? (
                  <p className="mt-2 rounded bg-error/10 p-2 text-xs font-semibold text-error">{operation.lastError}</p>
                ) : null}
                {operation.serverAck ? (
                  <p className="mt-2 text-xs font-semibold text-success">
                    Server acknowledged: {formatDate(operation.serverAck.syncedAt)}
                  </p>
                ) : null}
                {operation.status === 'failed' || operation.status === 'conflict' ? (
                  <Button
                    variant="secondary"
                    size="sm"
                    className="mt-3"
                    onClick={() => void retry(operation)}
                    disabled={!isOnline || isSyncing}
                  >
                    {operation.status === 'conflict'
                      ? operation.entityType === 'sale'
                        ? 'Refresh stock and retry'
                        : 'Retry after correction'
                      : 'Retry now'}
                  </Button>
                ) : null}
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  )
}
