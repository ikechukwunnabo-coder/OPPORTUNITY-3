import type { PropsWithChildren, ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Card, Icon } from '../ui'

type Step = {
  current: number
  total: number
  label: string
}

type OnboardingShellProps = PropsWithChildren & {
  title: string
  description: string
  step?: Step
  footer?: ReactNode
}

export function OnboardingShell({ title, description, step, footer, children }: OnboardingShellProps) {
  const progress = step ? Math.round((step.current / step.total) * 100) : 0

  return (
    <div className="min-h-screen bg-ivory px-4 py-6 sm:px-8">
      <div className="mx-auto max-w-2xl">
        <header className="mb-5 flex items-center justify-between gap-4">
          <Link to="/onboarding/welcome" className="flex items-center gap-2 font-bold text-navy">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-navy text-white">
              <Icon name="check" size={18} />
            </span>
            SMARTBIZ
          </Link>
          {step ? (
            <div className="text-right">
              <p className="text-xs font-semibold text-ink">{step.label}</p>
              <p className="text-xs text-ink">
                Step {step.current} of {step.total}
              </p>
            </div>
          ) : (
            <Link to="/login" className="text-sm font-semibold text-navy hover:underline">
              Back to sign in
            </Link>
          )}
        </header>

        {step ? (
          <div className="mb-5 h-1.5 overflow-hidden rounded-full bg-navy/10">
            <div className="h-full rounded-full bg-gold transition-all duration-300" style={{ width: `${progress}%` }} />
          </div>
        ) : null}

        <Card title={title} description={description}>
          {children}
          {footer ? <div className="mt-5 border-t border-line pt-4">{footer}</div> : null}
        </Card>

        <p className="mt-4 text-center text-xs text-ink">Your setup details are saved to your SMARTBIZ workspace.</p>
      </div>
    </div>
  )
}