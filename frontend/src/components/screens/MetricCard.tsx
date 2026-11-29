import { Button, Card, Icon, type IconName } from '../ui'

type MetricCardProps = {
  label: string
  value: string
  hint: string
  icon: IconName
  actionLabel?: string
  onAction?: () => void
}

export function MetricCard({ label, value, hint, icon, actionLabel, onAction }: MetricCardProps) {
  return (
    <Card className="h-full overflow-hidden border-l-2 border-l-gold/70">
      <div className="flex h-full flex-col justify-between gap-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-navy/80">{label}</p>
            <p className="numeric mt-2 text-2xl font-bold leading-tight tracking-tight text-deep-navy">{value}</p>
          </div>
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-gold/15 text-navy">
            <Icon name={icon} size={19} />
          </span>
        </div>
        <div className="flex items-end justify-between gap-3 border-t border-line pt-3">
          <p className="text-xs leading-5 text-ink">{hint}</p>
          {actionLabel && onAction ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={onAction}
              aria-label={`${actionLabel}: ${label}`}
              className="-mr-2 shrink-0"
            >
              {actionLabel}
              <Icon name="arrowRight" size={15} />
            </Button>
          ) : null}
        </div>
      </div>
    </Card>
  )
}