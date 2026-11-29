import { useState } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Button, Icon } from '../ui'
import { useSubscriptionStatus } from '../../api/businesses'
import { useAuth } from '../../auth/authContext'
import { useOfflineSync } from '../../offline/offlineContext'
import { titleForPath } from '../../routes/routeMeta'
import { BottomNav } from './BottomNav'
import { Sidebar } from './Sidebar'

export function AppShell() {
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const location = useLocation()
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const { counts, isOnline } = useOfflineSync()
  const subscription = useSubscriptionStatus()
  const outstanding = counts.pending + counts.failed + counts.conflicts
  const syncLabel = `${
    outstanding > 0 ? `Synchronisation status, ${outstanding} items need attention` : 'Synchronisation status'
  }${!isOnline ? ', offline' : ''}`

  return (
    <div className="min-h-screen bg-ivory">
      <Sidebar collapsed={!sidebarOpen} onToggle={() => setSidebarOpen((open) => !open)} />

      <div className={`min-h-screen transition-[padding] duration-200 ${sidebarOpen ? 'md:pl-64' : 'md:pl-20'}`}>
        <header className="sticky top-0 z-30 border-b border-line bg-ivory/95 backdrop-blur">
          <div className="h-0.5 bg-gradient-to-r from-gold via-gold/40 to-transparent" />
          <div className="mx-auto flex h-16 max-w-app items-center gap-3 px-3 sm:px-5 md:px-7">
            <button
              type="button"
              onClick={() => setSidebarOpen((open) => !open)}
              className="hidden h-11 w-11 items-center justify-center rounded-md text-navy transition-colors hover:bg-navy/5 md:flex"
              aria-label={sidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}
            >
              <Icon name={sidebarOpen ? 'chevronLeft' : 'menu'} size={19} />
            </button>

            <div className="min-w-0 flex-1">
              <p className="eyebrow">Workspace</p>
              <p className="truncate text-base font-bold text-deep-navy">{titleForPath(location.pathname)}</p>
              <p className="hidden text-xs text-ink sm:block">
                {user ? `${user.username} • ` : ''}SMARTBIZ by Ben Digital Solutions
              </p>
            </div>

            <Button
              variant="secondary"
              onClick={() => navigate('/app/synchronization')}
              aria-label={syncLabel}
              className="h-11 px-2 sm:px-3"
            >
              <Icon name="sync" size={17} />
              <span className="hidden lg:inline">Sync status</span>
              {outstanding > 0 ? (
                <span className="numeric rounded-full bg-warning px-2 py-0.5 text-xs font-bold text-deep-navy">{outstanding}</span>
              ) : null}
              {!isOnline ? <span aria-hidden="true" className="h-2 w-2 rounded-full bg-error" /> : null}
            </Button>

            <Button variant="gold" onClick={() => navigate('/app/sales/new')} aria-label="New sale" className="h-11 px-2 sm:px-3">
              <Icon name="plus" size={17} />
              <span className="hidden sm:inline">New sale</span>
            </Button>

            <Button
              variant="ghost"
              onClick={() => void logout().then(() => navigate('/login'))}
              aria-label="Sign out"
              className="h-11 px-2 sm:px-3"
            >
              <span className="hidden lg:inline">Sign out</span>
            </Button>
          </div>
        </header>

        {subscription.data?.is_active === false ? (
          <div
            role="status"
            aria-live="polite"
            className="mx-auto flex max-w-app flex-wrap items-center gap-2 border-l-2 border-l-warning bg-warning/20 px-3 py-2 text-sm text-deep-navy sm:px-5 md:px-7"
          >
            <span className="font-bold">Your plan is inactive.</span>
            <span className="text-ink">Business features are paused until your subscription is renewed.</span>
            <button
              type="button"
              onClick={() => navigate('/app/settings')}
              className="text-link min-h-11 rounded-md px-2"
            >
              Review plan in Settings
            </button>
          </div>
        ) : null}

        {!isOnline ? (
          <div
            role="status"
            aria-live="polite"
            className="mx-auto flex max-w-app flex-wrap items-center gap-2 border-l-2 border-l-error bg-error/5 px-3 py-2 text-sm text-deep-navy sm:px-5 md:px-7"
          >
            <span className="font-bold">You are offline.</span>
            <span className="text-ink">Sales you record are queued on this device until you reconnect.</span>
            <button
              type="button"
              onClick={() => navigate('/app/synchronization')}
              className="text-link min-h-11 rounded-md px-2"
            >
              View sync status
            </button>
          </div>
        ) : null}

        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto max-w-app space-y-6 px-3 pb-28 pt-6 sm:px-5 md:px-7 md:pb-10"
        >
          <Outlet />
        </main>
      </div>

      <BottomNav />
    </div>
  )
}
