import { Card, Icon, StateBlock, StatusPill } from '../../components/ui'
import { PageHeader } from '../../components/screens'

export function SynchronisationStatusScreen() {
  return (
    <div className="space-y-5">
      <PageHeader
        title="Synchronisation status"
        description="Where offline queue status will appear when synchronisation ships."
      />
      <StateBlock
        variant="loading"
        title="Synchronisation arrives in Phase 5"
        description="All records shown elsewhere in the app are already saved directly to the server."
      />
      <Card title="Planned capabilities">
        <div className="grid gap-3 sm:grid-cols-2">
          {[
            'Queue sales and stock edits on this device',
            'Replay changes when the connection returns',
            'Surface conflicts for review',
          ].map((item) => (
            <div key={item} className="flex items-center justify-between gap-3 rounded-lg border border-line bg-ivory/60 p-3">
              <p className="text-sm font-semibold text-deep-navy">{item}</p>
              <StatusPill variant="neutral">Planned</StatusPill>
            </div>
          ))}
        </div>
      </Card>
      <div className="flex items-center gap-2 text-sm text-ink">
        <Icon name="sync" size={17} />
        <span>No sync actions are available yet.</span>
      </div>
    </div>
  )
}
