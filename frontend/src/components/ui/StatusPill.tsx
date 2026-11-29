import type { ReactNode } from 'react'

type Variant = 'neutral' | 'success' | 'warning' | 'error' | 'gold'

const variants: Record<Variant, string> = {
  neutral: 'border border-navy/10 bg-navy/5 text-navy',
  success: 'border border-success/20 bg-success/10 text-[#0F6E3E]',
  warning: 'border border-warning/30 bg-warning/15 text-deep-navy',
  error: 'border border-error/20 bg-error/10 text-[#9F2F2F]',
  gold: 'border border-gold/40 bg-gold/20 text-deep-navy',
}

export function StatusPill({ variant = 'neutral', children }: { variant?: Variant; children: ReactNode }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide ${variants[variant]}`}
    >
      {children}
    </span>
  )
}