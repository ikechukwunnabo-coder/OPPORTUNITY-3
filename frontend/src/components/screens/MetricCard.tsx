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
    <Card className="h-full">
      <div className="flex h-full flex-col justify-between gap-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-ink">{label}</p>
            <p className="mt-2 text-2xl font-bold text-deep-navy">{value}</p>
          </div>
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-navy/10 text-navy">
            <Icon name={icon} size={19} />
          </span>
        </div>
        <div className="flex items-end justify-between gap-3">
          <p className="text-xs text-ink">{hint}</p>
          {actionLabel && onAction ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={onAction}
              aria-label={`${actionLabel}: ${label}`}
              className="-mr-2"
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