import type { ReactNode } from 'react'
import { Icon, type IconName } from './Icon'

type Variant = 'loading' | 'empty' | 'success' | 'error'

type StateBlockProps = {
  variant: Variant
  title: string
  description?: string
  action?: ReactNode
  compact?: boolean
}

const config: Record<Variant, { icon: IconName; wrapper: string; iconWrap: string }> = {
  loading: {
    icon: 'sync',
    wrapper: 'border-navy/10 bg-ivory',
    iconWrap: 'bg-navy/10 text-navy',
  },
  empty: {
    icon: 'empty',
    wrapper: 'border-line border-l-2 border-l-gold bg-white',
    iconWrap: 'bg-gold/15 text-deep-navy',
  },
  success: {
    icon: 'check',
    wrapper: 'border-success/20 bg-success/5',
    iconWrap: 'bg-success/15 text-[#0F6E3E]',
  },
  error: {
    icon: 'alert',
    wrapper: 'border-error/20 border-l-2 border-l-error bg-error/5',
    iconWrap: 'bg-error/15 text-[#9F2F2F]',
  },
}

export function StateBlock({ variant, title, description, action, compact = false }: StateBlockProps) {
  const item = config[variant]
  return (
    <div
      role={variant === 'error' ? 'alert' : 'status'}
      className={`flex ${compact ? 'gap-3' : 'flex-col items-center gap-3 px-4 py-8 text-center sm:flex-row sm:text-left'} rounded-panel border ${item.wrapper}`}
    >
      <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${item.iconWrap}`}>
        <Icon name={item.icon} />
      </span>
      <div className={compact ? 'flex-1' : 'flex-1'}>
        <p className="text-sm font-semibold text-deep-navy">{title}</p>
        {description ? <p className="mt-1 text-sm text-ink">{description}</p> : null}
      </div>
      {action}
    </div>
  )
}