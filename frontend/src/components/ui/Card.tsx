import type { ReactNode } from 'react'

type CardProps = {
  title?: string
  description?: string
  actions?: ReactNode
  children: ReactNode
  className?: string
}

export function Card({ title, description, actions, children, className = '' }: CardProps) {
  return (
    <section className={`panel ${className}`}>
      {title || actions ? (
        <header className="flex flex-col gap-3 border-b border-line bg-gradient-to-r from-white to-ivory/50 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div>
            {title ? (
              <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-[0.12em] text-navy">
                <span aria-hidden="true" className="h-3.5 w-0.5 rounded-full bg-gold" />
                {title}
              </h2>
            ) : null}
            {description ? <p className="mt-1.5 text-sm leading-5 text-ink">{description}</p> : null}
          </div>
          {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
        </header>
      ) : null}
      <div className="p-4 sm:p-5">{children}</div>
    </section>
  )
}