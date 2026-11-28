import 'fake-indexeddb/auto'
import '@testing-library/jest-dom/vitest'
import { afterEach, beforeEach, vi } from 'vitest'
import { TOKEN_STORAGE_KEY, USER_STORAGE_KEY } from '../lib/apiClient'
import { queryClient } from '../lib/queryClient'

const user = {
  id: 'user-1',
  email: 'tester@example.com',
  username: 'Tester',
  email_verified: true,
}

function payloadFor(url: string): unknown {
  if (url.includes('/auth/me/')) return user
  if (url.includes('/inventory/low-stock/')) return []
  if (url.includes('/reports/')) {
    return {
      sales_count: 0,
      gross_sales: '0.00',
      discounts: '0.00',
      item_discounts: '0.00',
      sale_discounts: '0.00',
      tax: '0.00',
      net_sales: '0.00',
      total_billed: '0.00',
      payments_received: '0.00',
      outstanding: '0.00',
      today_sales: '0.00',
      month_sales: '0.00',
      month_expenses: '0.00',
      outstanding_customer_debt: '0.00',
      inventory_valuation: '0.00',
      recent_transactions: [],
      expense_count: 0,
      operating_expenses: '0.00',
      product_count: 0,
      inventory_value: '0.00',
      low_stock_count: 0,
      customers_with_debt: 0,
      total_outstanding: '0.00',
      rows: [],
      revenue: '0.00',
      cost_of_goods_sold: '0.00',
      gross_profit: '0.00',
      operating_profit: '0.00',
      owner_contributions: '0.00',
      owner_withdrawals: '0.00',
      low_stock_products: [],
    }
  }
  if (url.includes('/products/categories/') || url.includes('/expenses/categories/')) {
    return { count: 0, next: null, previous: null, results: [] }
  }
  if (/\/(sales|products|customers|suppliers|purchases|expenses|adjustments|movements)\/[^/?]+\/$/.test(url)) {
    return { id: 'record-1', name: 'Test record', reference: 'REF-1', status: 'completed' }
  }
  return { count: 0, next: null, previous: null, results: [] }
}

beforeEach(() => {
  localStorage.clear()
  localStorage.setItem(TOKEN_STORAGE_KEY, 'test-token')
  localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user))
  queryClient.clear()
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
      const payload = payloadFor(url)
      return {
        status: 200,
        ok: true,
        headers: new Headers({ 'Content-Type': 'application/json' }),
        text: async () => JSON.stringify(payload),
      }
    }),
  )
})

afterEach(() => {
  vi.unstubAllGlobals()
})
