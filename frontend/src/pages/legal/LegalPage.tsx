import { Link } from 'react-router-dom'
import { Card } from '../../components/ui'

export type LegalSection = {
  heading: string
  paragraphs: string[]
}

type LegalPageProps = {
  title: string
  updated: string
  intro: string
  sections: LegalSection[]
}

export function LegalPage({ title, updated, intro, sections }: LegalPageProps) {
  return (
    <main id="main-content" tabIndex={-1} className="min-h-screen bg-ivory px-4 py-10">
      <div className="mx-auto max-w-3xl space-y-5">
        <div>
          <h1 className="text-2xl font-bold text-deep-navy">{title}</h1>
          <p className="mt-2 text-sm text-ink">Last updated: {updated}</p>
        </div>
        <Card>
          <div className="space-y-6 text-sm leading-relaxed text-ink">
            <p>{intro}</p>
            {sections.map((section) => (
              <section key={section.heading}>
                <h2 className="mb-2 text-base font-semibold text-deep-navy">{section.heading}</h2>
                {section.paragraphs.map((paragraph) => (
                  <p key={paragraph} className="mb-2">
                    {paragraph}
                  </p>
                ))}
              </section>
            ))}
          </div>
        </Card>
        <p className="text-sm text-ink">
          Questions about this notice? Contact your SMARTBIZ administrator or{' '}
          <Link to="/login" className="font-semibold text-navy underline">
            return to sign in
          </Link>
          .
        </p>
      </div>
    </main>
  )
}
