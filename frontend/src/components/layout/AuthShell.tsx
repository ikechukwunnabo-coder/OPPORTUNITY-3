import type { ReactNode } from 'react'
import { BrandMark } from './BrandMark'

type AuthShellProps = {
  title: string
  description: string
  children: ReactNode
}

export function AuthShell({ title, description, children }: AuthShellProps) {
  return (
    <div className="min-h-screen bg-ivory lg:grid lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-deep-navy px-10 py-12 text-white lg:flex">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div className="absolute -right-24 top-20 h-72 w-72 rounded-full border border-gold/20" />
          <div className="absolute -right-6 top-44 h-96 w-96 rounded-full border border-white/10" />
          <div className="absolute bottom-0 left-0 h-1 w-full bg-gold/70" />
        </div>
        <BrandMark inverse className="relative" />
        <div className="relative max-w-md">
          <p className="text-xs font-bold uppercase tracking-[0.24em] text-gold">Built for daily trade</p>
          <p className="mt-3 text-4xl font-bold leading-tight tracking-tight">Sales, stock, and money in one ledger.</p>
          <p className="mt-4 text-sm leading-6 text-white/70">
            A calm, offline-ready workspace for the transactions that keep your business moving.
          </p>
        </div>
        <dl className="relative grid grid-cols-3 gap-4 border-t border-white/15 pt-6">
          <div>
            <dt className="text-[11px] font-bold uppercase tracking-[0.16em] text-white/75">Record</dt>
            <dd className="mt-1 text-sm font-semibold text-white">Every sale</dd>
          </div>
          <div>
            <dt className="text-[11px] font-bold uppercase tracking-[0.16em] text-white/75">Reconcile</dt>
            <dd className="mt-1 text-sm font-semibold text-white">Every payment</dd>
          </div>
          <div>
            <dt className="text-[11px] font-bold uppercase tracking-[0.16em] text-white/75">Review</dt>
            <dd className="mt-1 text-sm font-semibold text-white">Every decision</dd>
          </div>
        </dl>
      </aside>

      <main id="main-content" tabIndex={-1} className="flex items-center justify-center px-4 py-10 sm:px-8">
        <div className="w-full max-w-md">
          <div className="mb-8 lg:hidden">
            <BrandMark />
          </div>
          <div className="mb-6">
            <p className="eyebrow">SMARTBIZ account</p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-deep-navy">{title}</h1>
            <p className="mt-2 text-sm leading-6 text-ink">{description}</p>
          </div>
          {children}
        </div>
      </main>
    </div>
  )
}
