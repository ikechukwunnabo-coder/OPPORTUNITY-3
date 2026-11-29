import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { queryKeys } from '../lib/queryClient'
import { OfflineSyncContext, emptySyncCounts } from './offlineContext'
import { getSyncCounts, getSyncMetadata } from './store'
import { startSyncEngine, syncPendingOperations, SYNC_UPDATED_EVENT } from './syncEngine'
import type { SyncCounts, SyncSummary } from './types'

export function OfflineSyncProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const mountedRef = useRef(true)
  const [counts, setCounts] = useState<SyncCounts>(emptySyncCounts)
  const [isOnline, setIsOnline] = useState(() => (typeof navigator === 'undefined' ? true : navigator.onLine))
  const [isSyncing, setIsSyncing] = useState(false)
  const [lastResult, setLastResult] = useState<SyncSummary | null>(null)
  const [lastSyncedAt, setLastSyncedAt] = useState<string | undefined>(undefined)

  const refresh = useCallback(async () => {
    const [nextCounts, nextSyncedAt] = await Promise.all([
      getSyncCounts(),
      getSyncMetadata<string>('lastSyncAt'),
    ])
    if (!mountedRef.current) return
    setCounts(nextCounts)
    setLastSyncedAt(nextSyncedAt)
  }, [])

  const syncNow = useCallback(async () => {
    if (mountedRef.current) setIsSyncing(true)
    try {
      const result = await syncPendingOperations()
      if (!mountedRef.current) return result
      setLastResult(result)
      await refresh()
      if (result.synced > 0 && mountedRef.current) {
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: queryKeys.sales.all }),
          queryClient.invalidateQueries({ queryKey: queryKeys.expenses.all }),
          queryClient.invalidateQueries({ queryKey: queryKeys.customers.all }),
          queryClient.invalidateQueries({ queryKey: queryKeys.inventory.all }),
          queryClient.invalidateQueries({ queryKey: queryKeys.reports.all }),
        ])
      }
      return result
    } finally {
      if (mountedRef.current) setIsSyncing(false)
    }
  }, [queryClient, refresh])

  useEffect(() => {
    mountedRef.current = true
    void refresh().catch(() => undefined)
    const stop = startSyncEngine()
    const updateOnline = () => setIsOnline(navigator.onLine)
    window.addEventListener('online', updateOnline)
    window.addEventListener('offline', updateOnline)
    return () => {
      mountedRef.current = false
      stop()
      window.removeEventListener('online', updateOnline)
      window.removeEventListener('offline', updateOnline)
    }
  }, [refresh])

  useEffect(() => {
    const onUpdate = () => {
      void refresh().catch(() => undefined)
    }
    window.addEventListener(SYNC_UPDATED_EVENT, onUpdate)
    return () => window.removeEventListener(SYNC_UPDATED_EVENT, onUpdate)
  }, [refresh])

  const value = useMemo(
    () => ({ counts, isOnline, isSyncing, lastResult, lastSyncedAt, syncNow, refresh }),
    [counts, isOnline, isSyncing, lastResult, lastSyncedAt, syncNow, refresh],
  )

  return <OfflineSyncContext.Provider value={value}>{children}</OfflineSyncContext.Provider>
}
