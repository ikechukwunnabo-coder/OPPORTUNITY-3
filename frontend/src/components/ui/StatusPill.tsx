import type { ReactNode } from 'react'

type Variant = 'neutral' | 'success' | 'warning' | 'error' | 'gold'

const variants: Record<Variant, string> = {
  neutral: 'bg-navy/5 text-navy',
  success: 'bg-success/10 text-[#0F6E3E]',
  warning: 'bg-warning/15 text-deep-navy',
  error: 'bg-error/10 text-error',
  gold: 'bg-gold/20 text-deep-navy',
}

export function StatusPill({ variant = 'neutral', children }: { variant?: Variant; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${variants[variant]}`}>
      {children}
    </span>
  )
}