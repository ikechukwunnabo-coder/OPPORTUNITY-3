import { Link, NavLink } from 'react-router-dom'
import { Icon, type IconName } from '../ui'
import { mainRoutes, navPathFor, routeGroups } from '../../routes/routeMeta'

type SidebarProps = {
  collapsed: boolean
  onToggle: () => void
}

export function Sidebar({ collapsed, onToggle }: SidebarProps) {
  return (
    <aside
      className={`fixed inset-y-0 left-0 z-40 hidden flex-col border-r border-navy/10 bg-white transition-[width] duration-200 md:flex ${collapsed ? 'w-20' : 'w-64'}`}
    >
      <div className={`flex h-16 items-center border-b border-line ${collapsed ? 'justify-center px-2' : 'justify-between px-4'}`}>
        <Link to="/app/dashboard" className="flex min-w-0 items-center gap-2 font-bold text-navy" aria-label="SMARTBIZ dashboard">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-navy text-white">
            <Icon name="check" size={18} />
          </span>
          {collapsed ? null : <span className="truncate">SMARTBIZ</span>}
        </Link>
        {collapsed ? null : (
          <button
            type="button"
            onClick={onToggle}
            className="flex h-11 w-11 items-center justify-center rounded-lg text-navy transition-colors hover:bg-navy/5"
            aria-label="Collapse sidebar"
          >
            <Icon name="chevronLeft" size={18} />
          </button>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto px-2 py-4" aria-label="Main navigation">
        {routeGroups.map((group) => (
          <div key={group.group} className="mb-5">
            {collapsed ? null : (
              <p className="px-3 pb-2 text-xs font-semibold uppercase tracking-wide text-ink">{group.label}</p>
            )}
            <div className="space-y-1">
              {mainRoutes
                .filter((route) => route.group === group.group)
                .map((route) => (
                  <NavLink
                    key={route.path}
                    to={navPathFor(route.path)}
                    end={route.path === '/app/dashboard'}
                    title={route.label}
                    className={({ isActive }) =>
                      `flex h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors ${
                        isActive ? 'bg-navy text-white' : 'text-deep-navy hover:bg-ivory'
                      } ${collapsed ? 'justify-center px-0' : ''}`
                    }
                  >
                    <Icon name={route.icon as IconName} size={19} />
                    {collapsed ? null : <span className="truncate">{route.label}</span>}
                  </NavLink>
                ))}
            </div>
          </div>
        ))}
      </nav>

      <div className="flex items-center justify-center border-t border-line p-3">
        {collapsed ? (
          <button
            type="button"
            onClick={onToggle}
            className="flex h-11 w-11 items-center justify-center rounded-lg text-navy transition-colors hover:bg-navy/5"
            aria-label="Expand sidebar"
          >
            <Icon name="chevronRight" size={18} />
          </button>
        ) : (
          <p className="text-center text-xs text-ink">SMARTBIZ workspace</p>
        )}
      </div>
    </aside>
  )
}