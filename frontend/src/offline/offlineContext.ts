import { createContext, useContext } from 'react'
import type { SyncCounts, SyncSummary } from './types'

export type OfflineSyncContextValue = {
  counts: SyncCounts
  isOnline: boolean
  isSyncing: boolean
  lastResult: SyncSummary | null
  lastSyncedAt?: string
  syncNow: () => Promise<SyncSummary>
  refresh: () => Promise<void>
}

export const emptySyncCounts: SyncCounts = { pending: 0, failed: 0, conflicts: 0, synced: 0 }

export const OfflineSyncContext = createContext<OfflineSyncContextValue | null>(null)

export function useOfflineSync(): OfflineSyncContextValue {
  const context = useContext(OfflineSyncContext)
  if (!context) throw new Error('useOfflineSync must be used inside OfflineSyncProvider.')
  return context
}
