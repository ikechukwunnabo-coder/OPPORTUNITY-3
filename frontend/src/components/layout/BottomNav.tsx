import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Icon, type IconName } from '../ui'
import { mainRoutes, navPathFor } from '../../routes/routeMeta'

const primary = [
  { label: 'Home', path: '/app/dashboard', icon: 'dashboard' as IconName },
  { label: 'Sales', path: '/app/sales', icon: 'sales' as IconName },
  { label: 'Products', path: '/app/products', icon: 'products' as IconName },
  { label: 'Stock', path: '/app/inventory', icon: 'inventory' as IconName },
]

const excludedPaths = [
  '/app/dashboard',
  '/app/sales',
  '/app/sales/new',
  '/app/sales/:id',
  '/app/products',
  '/app/products/new',
  '/app/products/:id/edit',
  '/app/inventory',
  '/app/inventory/adjustments',
  '/app/expenses/new',
]

const moreRoutes = mainRoutes.filter((route) => !excludedPaths.includes(route.path))

export function BottomNav() {
  const location = useLocation()
  const [moreOpen, setMoreOpen] = useState(false)

  useEffect(() => {
    setMoreOpen(false)
  }, [location.pathname])

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 border-t border-navy/10 bg-white/95 backdrop-blur md:hidden"
      aria-label="Mobile navigation"
      onKeyDown={(event) => {
        if (event.key === 'Escape') setMoreOpen(false)
      }}
    >
      {moreOpen ? (
        <div
          id="mobile-more-screens"
          className="absolute inset-x-0 bottom-full max-h-[60vh] overflow-y-auto border-t border-line bg-white p-4 shadow-lift"
        >
          <div className="mb-3 flex items-center justify-between">
            <p className="text-sm font-semibold text-deep-navy">More screens</p>
            <button
              type="button"
              onClick={() => setMoreOpen(false)}
              className="flex h-11 w-11 items-center justify-center rounded-lg text-navy hover:bg-navy/5"
              aria-label="Close more screens"
            >
              <Icon name="close" size={18} />
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {moreRoutes.map((route) => (
              <Link
                key={route.path}
                to={navPathFor(route.path)}
                onClick={() => setMoreOpen(false)}
                className="flex h-11 items-center gap-2 rounded-lg border border-line px-3 text-sm font-medium text-deep-navy hover:bg-ivory"
              >
                <Icon name={route.icon as IconName} size={17} />
                <span className="truncate">{route.label}</span>
              </Link>
            ))}
          </div>
        </div>
      ) : null}

      <div className="grid grid-cols-5 pb-[env(safe-area-inset-bottom)]">
        {primary.map((item) => {
          const active = location.pathname === item.path || location.pathname.startsWith(`${item.path}/`)
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors ${
                active ? 'text-navy' : 'text-ink'
              }`}
              aria-current={active ? 'page' : undefined}
            >
              <Icon name={item.icon} size={20} />
              <span>{item.label}</span>
            </Link>
          )
        })}
        <button
          type="button"
          onClick={() => setMoreOpen((open) => !open)}
          aria-expanded={moreOpen}
          aria-controls="mobile-more-screens"
          className={`flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors ${
            moreOpen ? 'text-navy' : 'text-ink'
          }`}
        >
          <Icon name="more" size={20} />
          <span>More</span>
        </button>
      </div>
    </nav>
  )
}