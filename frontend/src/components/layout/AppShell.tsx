import { useState } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Button, Icon } from '../ui'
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
  const outstanding = counts.pending + counts.failed + counts.conflicts

  return (
    <div className="min-h-screen bg-ivory">
      <Sidebar collapsed={!sidebarOpen} onToggle={() => setSidebarOpen((open) => !open)} />

      <div className={`min-h-screen transition-[padding] duration-200 ${sidebarOpen ? 'md:pl-64' : 'md:pl-20'}`}>
        <header className="sticky top-0 z-30 border-b border-navy/10 bg-ivory/95 backdrop-blur">
          <div className="mx-auto flex h-16 max-w-app items-center gap-3 px-3 sm:px-5 md:px-7">
            <button
              type="button"
              onClick={() => setSidebarOpen((open) => !open)}
              className="hidden h-10 w-10 items-center justify-center rounded-lg text-navy transition-colors hover:bg-navy/5 md:flex"
              aria-label={sidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}
            >
              <Icon name={sidebarOpen ? 'chevronLeft' : 'menu'} size={19} />
            </button>

            <div className="min-w-0 flex-1">
              <p className="truncate text-lg font-bold text-deep-navy">{titleForPath(location.pathname)}</p>
              <p className="hidden text-xs text-ink sm:block">
                {user ? `${user.username} • ` : ''}SMARTBIZ by Ben Digital Solutions
              </p>
            </div>

            <Button
              variant="secondary"
              onClick={() => navigate('/app/synchronization')}
              aria-label="Synchronisation status"
              className="h-10 px-2 sm:px-3"
            >
              <Icon name="sync" size={17} />
              <span className="hidden lg:inline">Sync status</span>
              {outstanding > 0 ? (
                <span className="rounded-full bg-warning px-2 py-0.5 text-xs font-bold text-deep-navy">{outstanding}</span>
              ) : null}
              {!isOnline ? (
                <span className="h-2 w-2 rounded-full bg-error" aria-label="Offline" />
              ) : null}
            </Button>

            <Button onClick={() => navigate('/app/sales/new')} aria-label="New sale" className="h-10 px-2 sm:px-3">
              <Icon name="plus" size={17} />
              <span className="hidden sm:inline">New sale</span>
            </Button>

            <Button
              variant="ghost"
              onClick={() => void logout().then(() => navigate('/login'))}
              aria-label="Sign out"
              className="h-10 px-2 sm:px-3"
            >
              <span className="hidden lg:inline">Sign out</span>
            </Button>
          </div>
        </header>

        <main className="mx-auto max-w-app px-3 pb-28 pt-4 sm:px-5 md:px-7 md:pb-10">
          <Outlet />
        </main>
      </div>

      <BottomNav />
    </div>
  )
}