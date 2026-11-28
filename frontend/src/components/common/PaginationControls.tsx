import { Button } from '../ui'

type PaginationControlsProps = {
  page: number
  count: number
  pageSize: number
  onPageChange: (page: number) => void
}

export function PaginationControls({ page, count, pageSize, onPageChange }: PaginationControlsProps) {
  const pageCount = Math.max(1, Math.ceil(count / pageSize))
  const current = Math.min(Math.max(page, 1), pageCount)
  const from = count === 0 ? 0 : (current - 1) * pageSize + 1
  const to = Math.min(current * pageSize, count)

  return (
    <nav aria-label="Pagination" className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
      <p className="text-xs text-ink">
        Showing {from}-{to} of {count}
      </p>
      <div className="flex items-center gap-2">
        <Button
          variant="secondary"
          size="sm"
          disabled={current <= 1}
          onClick={() => onPageChange(current - 1)}
          aria-label="Previous page"
        >
          Previous
        </Button>
        <span className="text-xs font-semibold text-deep-navy" aria-live="polite">
          Page {current} of {pageCount}
        </span>
        <Button
          variant="secondary"
          size="sm"
          disabled={current >= pageCount}
          onClick={() => onPageChange(current + 1)}
          aria-label="Next page"
        >
          Next
        </Button>
      </div>
    </nav>
  )
}
