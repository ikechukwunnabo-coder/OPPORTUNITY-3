import { QueryClient } from '@tanstack/react-query'
import { APIError } from './apiClient'

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: false,
      retry: (failureCount, error) => error instanceof APIError && error.status >= 500 && failureCount < 1,
    },
    mutations: { retry: false },
  },
})

export const queryKeys = {
  all: ['smartbiz'] as const,
  auth: {
    all: ['smartbiz', 'auth'] as const,
    me: () => ['smartbiz', 'auth', 'me'] as const,
  },
  businesses: {
    all: ['smartbiz', 'businesses'] as const,
    me: () => ['smartbiz', 'businesses', 'me'] as const,
    settings: () => ['smartbiz', 'businesses', 'settings'] as const,
    plans: () => ['smartbiz', 'businesses', 'plans'] as const,
    subscription: () => ['smartbiz', 'businesses', 'subscription'] as const,
  },
  products: {
    all: ['smartbiz', 'products'] as const,
    lists: () => ['smartbiz', 'products', 'list'] as const,
    list: (filters: Record<string, string | number | undefined>) =>
      ['smartbiz', 'products', 'list', filters] as const,
    details: () => ['smartbiz', 'products', 'detail'] as const,
    detail: (id: string) => ['smartbiz', 'products', 'detail', id] as const,
    categories: () => ['smartbiz', 'products', 'categories'] as const,
  },
  sales: {
    all: ['smartbiz', 'sales'] as const,
    lists: () => ['smartbiz', 'sales', 'list'] as const,
    list: (filters: Record<string, string | number | undefined>) =>
      ['smartbiz', 'sales', 'list', filters] as const,
    details: () => ['smartbiz', 'sales', 'detail'] as const,
    detail: (id: string) => ['smartbiz', 'sales', 'detail', id] as const,
  },
  payments: {
    all: ['smartbiz', 'payments'] as const,
    lists: () => ['smartbiz', 'payments', 'list'] as const,
    list: (filters: Record<string, string | number | undefined>) =>
      ['smartbiz', 'payments', 'list', filters] as const,
  },
  customers: {
    all: ['smartbiz', 'customers'] as const,
    lists: () => ['smartbiz', 'customers', 'list'] as const,
    list: (filters: Record<string, string | number | undefined>) =>
      ['smartbiz', 'customers', 'list', filters] as const,
    details: () => ['smartbiz', 'customers', 'detail'] as const,
    detail: (id: string) => ['smartbiz', 'customers', 'detail', id] as const,
    balance: (id: string) => ['smartbiz', 'customers', 'balance', id] as const,
    history: (id: string) => ['smartbiz', 'customers', 'history', id] as const,
  },
  suppliers: {
    all: ['smartbiz', 'suppliers'] as const,
    lists: () => ['smartbiz', 'suppliers', 'list'] as const,
    list: (filters: Record<string, string | number | undefined>) =>
      ['smartbiz', 'suppliers', 'list', filters] as const,
  },
  purchases: {
    all: ['smartbiz', 'purchases'] as const,
    lists: () => ['smartbiz', 'purchases', 'list'] as const,
    list: (filters: Record<string, string | number | undefined>) =>
      ['smartbiz', 'purchases', 'list', filters] as const,
  },
  expenses: {
    all: ['smartbiz', 'expenses'] as const,
    lists: () => ['smartbiz', 'expenses', 'list'] as const,
    list: (filters: Record<string, string | number | undefined>) =>
      ['smartbiz', 'expenses', 'list', filters] as const,
    categories: () => ['smartbiz', 'expenses', 'categories'] as const,
  },
  inventory: {
    all: ['smartbiz', 'inventory'] as const,
    adjustments: (filters?: Record<string, string | number | undefined>) =>
      ['smartbiz', 'inventory', 'adjustments', filters ?? {}] as const,
    movements: (filters?: Record<string, string | number | undefined>) =>
      ['smartbiz', 'inventory', 'movements', filters ?? {}] as const,
    lowStock: () => ['smartbiz', 'inventory', 'low-stock'] as const,
  },
  reports: {
    all: ['smartbiz', 'reports'] as const,
    sales: (filters: Record<string, string | undefined>) => ['smartbiz', 'reports', 'sales', filters] as const,
    expenses: (filters: Record<string, string | undefined>) => ['smartbiz', 'reports', 'expenses', filters] as const,
    inventory: () => ['smartbiz', 'reports', 'inventory'] as const,
    debts: () => ['smartbiz', 'reports', 'debts'] as const,
    profitAndLoss: (filters: Record<string, string | undefined>) =>
      ['smartbiz', 'reports', 'profit-and-loss', filters] as const,
    dashboard: () => ['smartbiz', 'reports', 'dashboard'] as const,
  },
}
