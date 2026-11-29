export type RouteGroup = 'overview' | 'operations' | 'management' | 'system'

export type RouteMeta = {
  path: string
  label: string
  group: RouteGroup
  icon: string
}

export const mainRoutes: RouteMeta[] = [
  { path: '/app/dashboard', label: 'Dashboard', group: 'overview', icon: 'dashboard' },
  { path: '/app/sales', label: 'Sales', group: 'operations', icon: 'sales' },
  { path: '/app/sales/new', label: 'New sale', group: 'operations', icon: 'plus' },
  { path: '/app/sales/:id', label: 'Sale details', group: 'operations', icon: 'sales' },
  { path: '/app/products', label: 'Products', group: 'operations', icon: 'products' },
  { path: '/app/products/new', label: 'Add product', group: 'operations', icon: 'plus' },
  { path: '/app/products/:id/edit', label: 'Edit product', group: 'operations', icon: 'products' },
  { path: '/app/inventory', label: 'Inventory', group: 'operations', icon: 'inventory' },
  { path: '/app/inventory/opening', label: 'Opening stock', group: 'operations', icon: 'inventory' },
  { path: '/app/inventory/adjustments', label: 'Adjust stock', group: 'operations', icon: 'inventory' },
  { path: '/app/expenses', label: 'Expenses', group: 'operations', icon: 'expenses' },
  { path: '/app/expenses/new', label: 'Add expense', group: 'operations', icon: 'plus' },
  { path: '/app/customers', label: 'Customers', group: 'management', icon: 'customers' },
  { path: '/app/customers/:id', label: 'Customer profile', group: 'management', icon: 'customers' },
  { path: '/app/customers/debts', label: 'Customer debts', group: 'management', icon: 'customers' },
  { path: '/app/suppliers', label: 'Suppliers', group: 'management', icon: 'suppliers' },
  { path: '/app/purchases', label: 'Purchases', group: 'management', icon: 'purchases' },
  { path: '/app/reports', label: 'Reports', group: 'overview', icon: 'reports' },
  { path: '/app/settings', label: 'Settings', group: 'system', icon: 'settings' },
  { path: '/app/synchronization', label: 'Synchronisation', group: 'system', icon: 'sync' },
]

export const authRoutes: RouteMeta[] = [
  { path: '/login', label: 'Login', group: 'system', icon: 'check' },
  { path: '/register', label: 'Registration', group: 'system', icon: 'plus' },
  { path: '/forgot-password', label: 'Forgot password', group: 'system', icon: 'alert' },
  { path: '/reset-password', label: 'Reset password', group: 'system', icon: 'check' },
  { path: '/verify-email', label: 'Email verification', group: 'system', icon: 'check' },
]

export const legalRoutes: RouteMeta[] = [
  { path: '/terms', label: 'Terms of Service', group: 'system', icon: 'check' },
  { path: '/privacy', label: 'Privacy Policy', group: 'system', icon: 'check' },
]

export const onboardingRoutes: RouteMeta[] = [
  { path: '/onboarding/welcome', label: 'Welcome', group: 'system', icon: 'check' },
  { path: '/onboarding/business', label: 'Business information', group: 'system', icon: 'settings' },
  { path: '/onboarding/category', label: 'Business category', group: 'system', icon: 'products' },
  { path: '/onboarding/currency', label: 'Currency and timezone', group: 'system', icon: 'settings' },
  { path: '/onboarding/products', label: 'Initial product setup', group: 'system', icon: 'products' },
]

export const allRoutes: RouteMeta[] = [
  ...authRoutes,
  ...legalRoutes,
  ...onboardingRoutes,
  ...mainRoutes,
]

export const routeGroups: { group: RouteGroup; label: string }[] = [
  { group: 'overview', label: 'Overview' },
  { group: 'operations', label: 'Daily work' },
  { group: 'management', label: 'People and stock' },
  { group: 'system', label: 'System' },
]

export function titleForPath(pathname: string) {
  const exact = mainRoutes.find((route) => route.path === pathname)
  if (exact) return exact.label

  const dynamic = mainRoutes.find(
    (route) => route.path.includes(':') && pathname.startsWith(route.path.split(':')[0]),
  )
  return dynamic?.label ?? 'SMARTBIZ'
}

export function samplePathFor(path: string) {
  if (path === '/app/sales/:id') return '/app/sales/details'
  if (path === '/app/products/:id/edit') return '/app/products/details/edit'
  if (path === '/app/customers/:id') return '/app/customers/details'
  return path
}

export function navPathFor(path: string) {
  if (path.includes('/:')) return path.slice(0, path.indexOf('/:'))
  return path
}
