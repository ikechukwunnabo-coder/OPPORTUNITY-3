import { Icon } from '../ui'

type BrandMarkProps = {
  compact?: boolean
  inverse?: boolean
  className?: string
}

export function BrandMark({ compact = false, inverse = false, className = '' }: BrandMarkProps) {
  return (
    <span
      className={`inline-flex items-center gap-2 font-bold tracking-tight ${inverse ? 'text-white' : 'text-brand'} ${className}`}
    >
      <span
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-md ${
          inverse ? 'bg-accent text-on-accent' : 'bg-brand text-on-brand'
        }`}
      >
        <Icon name="check" size={18} />
      </span>
      {compact ? null : <span>SMARTBIZ</span>}
    </span>
  )
}
