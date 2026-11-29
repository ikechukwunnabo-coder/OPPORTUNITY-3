import { StateBlock } from '../ui'
import { formatDateTime } from '../../lib/format'

type OfflineStockNoticeProps = {
  stale: boolean
  conflictMessage?: string | null
  lastCapturedAt?: string
}

export function OfflineStockNotice({ stale, conflictMessage, lastCapturedAt }: OfflineStockNoticeProps) {
  if (conflictMessage) {
    return (
      <StateBlock
        variant="error"
        title="Stale stock: sale needs correction"
        description={conflictMessage}
        compact
      />
    )
  }
  if (!stale) return null
  return (
    <div
      role="status"
      aria-live="polite"
      className="rounded-card border border-warning/40 bg-warning/10 p-3 text-sm text-deep-navy"
    >
      <p className="font-semibold">Offline stock snapshot is out of date</p>
      <p className="mt-1 text-xs">
        {lastCapturedAt ? `Captured ${formatDateTime(lastCapturedAt)}. ` : ''}
        Connect to the internet and refresh products before recording a sale, or a queued sale may be flagged as a stock conflict.
      </p>
    </div>
  )
}
