import type { ReactNode } from 'react'
import { StatusPill } from '../ui'

type PageHeaderProps = {
  title: string
  description: string
  actions?: ReactNode
  showSampleBadge?: boolean
}

export function PageHeader({ title, description, actions, showSampleBadge = false }: PageHeaderProps) {
  return (
    <header className="flex flex-col gap-4 border-b border-line pb-5 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <span aria-hidden="true" className="h-px w-8 bg-gold" />
          <p className="eyebrow">SMARTBIZ workspace</p>
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <h1 className="text-[1.75rem] font-bold leading-tight tracking-tight text-deep-navy sm:text-3xl">{title}</h1>
          {showSampleBadge ? <StatusPill variant="gold">Sample data</StatusPill> : null}
        </div>
        <p className="mt-1.5 max-w-2xl text-sm leading-6 text-ink">{description}</p>
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </header>
  )
}