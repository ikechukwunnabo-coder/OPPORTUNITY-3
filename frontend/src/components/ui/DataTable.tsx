import type { ReactNode } from 'react'
import { StateBlock } from './StateBlock'

export type Column<T> = {
  key: keyof T & string
  label: string
  align?: 'left' | 'right'
  render?: (row: T) => ReactNode
}

type DataTableProps<T> = {
  columns: Column<T>[]
  rows: T[]
  emptyMessage?: string
  caption: string
}

function cellValue<T>(row: T, column: Column<T>): ReactNode {
  if (column.render) return column.render(row)
  return String(row[column.key] ?? '')
}

export function DataTable<T extends { id: string }>({
  columns,
  rows,
  emptyMessage = 'Nothing here yet.',
  caption,
}: DataTableProps<T>) {
  if (rows.length === 0) {
    return <StateBlock variant="empty" title="No records to show" description={emptyMessage} />
  }

  return (
    <>
      <div className="space-y-2 md:hidden">
        {rows.map((row) => (
          <div key={row.id} className="rounded-xl border border-line bg-ivory/60 p-3">
            {columns.map((column) => (
              <div key={column.key} className="flex items-start justify-between gap-4 py-1.5">
                <span className="text-xs font-semibold uppercase tracking-wide text-ink">{column.label}</span>
                <span className="text-right text-sm font-medium text-deep-navy">{cellValue(row, column)}</span>
              </div>
            ))}
          </div>
        ))}
      </div>

      <div className="hidden overflow-x-auto md:block">
        <table className="w-full border-collapse text-sm">
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr className="border-b border-line text-left text-xs font-semibold uppercase tracking-wide text-ink">
              {columns.map((column) => (
                <th
                  key={column.key}
                  scope="col"
                  className={`px-3 py-2.5 ${column.align === 'right' ? 'text-right' : 'text-left'}`}
                >
                  {column.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className="border-b border-line/70 transition-colors hover:bg-ivory/60">
                {columns.map((column) => (
                  <td
                    key={column.key}
                    className={`px-3 py-3 text-deep-navy ${column.align === 'right' ? 'text-right' : 'text-left'}`}
                  >
                    {cellValue(row, column)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}