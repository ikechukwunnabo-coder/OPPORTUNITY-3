export type ChartDatum = {
  label: string
  value: number
  display?: string
}

export function MiniBarChart({ data, label }: { data: ChartDatum[]; label: string }) {
  const max = Math.max(...data.map((item) => item.value), 1)

  return (
    <div>
      <div className="flex h-40 items-end gap-2 sm:gap-3" role="img" aria-label={label}>
        {data.map((item) => (
          <div key={item.label} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
            <span className="numeric text-[11px] font-bold text-navy">{item.display ?? item.value}</span>
            <div
              className="w-full rounded-t-sm border-t-2 border-gold/60 bg-navy transition-colors duration-200 hover:bg-deep-navy"
              style={{ height: `${Math.max(8, (item.value / max) * 100)}%` }}
            />
            <span className="w-full truncate text-center text-[11px] text-ink">{item.label}</span>
          </div>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-4 text-xs text-ink">
        <span className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-sm bg-navy" /> Recorded
        </span>
        <span className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-sm bg-gold" /> Highlighted on hover
        </span>
      </div>
    </div>
  )
}