import type { PropsWithChildren, ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Card } from '../ui'
import { BrandMark } from './BrandMark'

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
    <main id="main-content" tabIndex={-1} className="min-h-screen bg-ivory px-4 py-6 sm:px-8">
      <div className="mx-auto max-w-2xl">
        <header className="mb-6 flex items-center justify-between gap-4 border-b border-line pb-5">
          <Link
            to="/onboarding/welcome"
            className="rounded-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
            aria-label="SMARTBIZ onboarding welcome"
          >
            <BrandMark />
          </Link>
          {step ? (
            <div className="text-right">
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-navy">{step.label}</p>
              <p className="numeric mt-1 text-xs text-ink">
                Step {step.current} of {step.total}
              </p>
            </div>
          ) : (
            <Link to="/login" className="text-link text-sm">
              Back to sign in
            </Link>
          )}
        </header>

        {step ? (
          <div
            className="mb-6 h-1.5 overflow-hidden rounded-full bg-navy/10"
            role="progressbar"
            aria-label="Setup progress"
            aria-valuenow={progress}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div className="h-full rounded-full bg-gold transition-all duration-300" style={{ width: `${progress}%` }} />
          </div>
        ) : null}

        <Card title={title} description={description}>
          {children}
          {footer ? <div className="mt-5 border-t border-line pt-4">{footer}</div> : null}
        </Card>

        <p className="mt-4 text-center text-xs text-ink">Your setup details are saved to your SMARTBIZ workspace.</p>
      </div>
    </main>
  )
}
