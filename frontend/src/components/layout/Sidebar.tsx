import { Link, NavLink } from 'react-router-dom'
import { Icon, type IconName } from '../ui'
import { mainRoutes, navPathFor, routeGroups } from '../../routes/routeMeta'
import { BrandMark } from './BrandMark'

type SidebarProps = {
  collapsed: boolean
  onToggle: () => void
}

export function Sidebar({ collapsed, onToggle }: SidebarProps) {
  return (
    <aside
      className={`fixed inset-y-0 left-0 z-40 hidden flex-col border-r border-white/10 bg-deep-navy text-white transition-[width] duration-200 md:flex ${collapsed ? 'w-20' : 'w-64'}`}
    >
      <div className={`flex h-16 items-center border-b border-white/10 ${collapsed ? 'justify-center px-2' : 'justify-between px-4'}`}>
        <Link
          to="/app/dashboard"
          className="rounded-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
          aria-label="SMARTBIZ dashboard"
        >
          <BrandMark inverse compact={collapsed} />
        </Link>
        {collapsed ? null : (
          <button
            type="button"
            onClick={onToggle}
            className="flex h-11 w-11 items-center justify-center rounded-md text-white/70 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
            aria-label="Collapse sidebar"
          >
            <Icon name="chevronLeft" size={18} />
          </button>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto px-2 py-5" aria-label="Main navigation">
        {routeGroups.map((group) => (
          <div key={group.group} className="mb-6">
            {collapsed ? null : (
              <p className="px-3 pb-2 text-[10px] font-bold uppercase tracking-[0.18em] text-white/80">{group.label}</p>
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
                      `flex h-11 items-center gap-3 rounded-md border-l-2 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold ${
                        isActive
                          ? 'border-l-gold bg-white/10 text-white'
                          : 'border-l-transparent text-white/70 hover:bg-white/10 hover:text-white'
                      } ${collapsed ? 'justify-center px-0' : 'px-3'}`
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

      <div className="border-t border-white/10 p-3">
        {collapsed ? (
          <button
            type="button"
            onClick={onToggle}
            className="flex h-11 w-11 items-center justify-center rounded-md text-white/70 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
            aria-label="Expand sidebar"
          >
            <Icon name="chevronRight" size={18} />
          </button>
        ) : (
          <p className="border-t border-gold/30 pt-3 text-center text-[11px] font-semibold uppercase tracking-[0.14em] text-white/75">
            SMARTBIZ workspace
          </p>
        )}
      </div>
    </aside>
  )
}
