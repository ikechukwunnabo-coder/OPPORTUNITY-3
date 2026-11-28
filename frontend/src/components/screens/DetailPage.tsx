import type { ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Card, Icon } from '../ui'
import { PageHeader } from './PageHeader'
import type { PageAction } from './ListPage'

type Fact = {
  label: string
  value: ReactNode
}

type DetailPageProps = {
  title: string
  description: string
  facts: Fact[]
  actions?: PageAction[]
  children?: ReactNode
}

export function DetailPage({ title, description, facts, actions = [], children }: DetailPageProps) {
  const navigate = useNavigate()

  function runAction(action: PageAction) {
    if (action.onClick) action.onClick()
    else if (action.to) navigate(action.to)
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title={title}
        description={description}
        actions={actions.map((action) => (
          <Button
            key={action.label}
            variant={action.variant ?? 'secondary'}
            disabled={action.disabled}
            title={action.disabled ? action.disabledReason : undefined}
            onClick={() => runAction(action)}
          >
            <Icon name="arrowRight" size={16} />
            {action.label}
          </Button>
        ))}
      />
      <Card title="Details" description="Live record details">
        <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {facts.map((fact) => (
            <div key={fact.label} className="rounded-lg border border-line bg-ivory/50 p-3">
              <dt className="text-xs font-semibold uppercase tracking-wide text-ink">{fact.label}</dt>
              <dd className="mt-1 text-sm font-semibold text-deep-navy">{fact.value}</dd>
            </div>
          ))}
        </dl>
      </Card>
      {children}
    </div>
  )
}