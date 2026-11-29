import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import App from '../App'
import {
  allRoutes,
  authRoutes,
  legalRoutes,
  mainRoutes,
  onboardingRoutes,
  samplePathFor,
} from './routeMeta'

const expectedHeadings: Record<string, string> = {
  '/login': 'Sign in to SMARTBIZ',
  '/register': 'Create your SMARTBIZ account',
  '/forgot-password': 'Reset your password',
  '/reset-password': 'Set a new password',
  '/verify-email': 'Verify your email',
  '/terms': 'Terms of Service',
  '/privacy': 'Privacy Policy',
  '/onboarding/welcome': 'Set up SMARTBIZ',
  '/onboarding/business': 'Tell us about your business',
  '/onboarding/category': 'What does your business sell?',
  '/onboarding/currency': 'Currency and time',
  '/onboarding/products': 'Add your first product',
  '/app/dashboard': 'Good morning',
  '/app/sales': 'Sales',
  '/app/sales/new': 'New sale',
  '/app/sales/:id': 'Sale details',
  '/app/products': 'Products',
  '/app/products/new': 'Add product',
  '/app/products/:id/edit': 'Edit product',
  '/app/inventory': 'Inventory overview',
  '/app/inventory/opening': 'Record opening stock',
  '/app/inventory/adjustments': 'Adjust stock',
  '/app/expenses': 'Expenses',
  '/app/expenses/new': 'Add expense',
  '/app/customers': 'Customers',
  '/app/customers/:id': 'Customer profile',
  '/app/customers/debts': 'Customer debt records',
  '/app/suppliers': 'Suppliers',
  '/app/purchases': 'Purchase records',
  '/app/reports': 'Reports',
  '/app/settings': 'Settings',
  '/app/synchronization': 'Synchronisation status',
}

describe('screen routes', () => {
  it('covers every route in routeMeta', () => {
    const configured = [
      ...authRoutes,
      ...legalRoutes,
      ...onboardingRoutes,
      ...mainRoutes,
    ].map((route) => route.path)
    expect(configured.sort()).toEqual(allRoutes.map((route) => route.path).sort())
    expect(configured).toHaveLength(32)
  })

  it.each(allRoutes.map((route) => route.path))('renders %s', async (path) => {
    render(
      <MemoryRouter initialEntries={[samplePathFor(path)]}>
        <App />
      </MemoryRouter>,
    )

    await waitFor(() => expect(screen.getAllByText(expectedHeadings[path]).length).toBeGreaterThan(0))
  })
})