import { useQuery } from '@tanstack/react-query'
import { apiDownload, apiGet } from '../lib/apiClient'
import { queryKeys } from '../lib/queryClient'
import { toQueryString } from '../lib/queryParams'
import type {
  CustomerDebtsReport,
  DashboardReport,
  ExpenseSummary,
  InventorySummary,
  ProfitAndLossReport,
  SalesSummary,
} from '../types/api'

export type ReportFilters = { date_from?: string; date_to?: string }

export const reportsApi = {
  salesSummary: (filters: ReportFilters = {}) => apiGet<SalesSummary>(`reports/sales-summary/${toQueryString(filters)}`),
  expenseSummary: (filters: ReportFilters = {}) => apiGet<ExpenseSummary>(`reports/expense-summary/${toQueryString(filters)}`),
  inventorySummary: () => apiGet<InventorySummary>('reports/inventory-summary/'),
  customerDebts: () => apiGet<CustomerDebtsReport>('reports/customer-debts/'),
  profitAndLoss: (filters: ReportFilters = {}) => apiGet<ProfitAndLossReport>(`reports/profit-and-loss/${toQueryString(filters)}`),
  dashboard: () => apiGet<DashboardReport>('reports/dashboard/'),
  salesCsv: (filters: ReportFilters = {}) =>
    apiDownload(`reports/sales-export/${toQueryString(filters)}`),
}

export function useSalesSummary(filters: ReportFilters = {}) {
  return useQuery({
    queryKey: queryKeys.reports.sales(filters),
    queryFn: () => reportsApi.salesSummary(filters),
  })
}

export function useExpenseSummary(filters: ReportFilters = {}) {
  return useQuery({
    queryKey: queryKeys.reports.expenses(filters),
    queryFn: () => reportsApi.expenseSummary(filters),
  })
}

export function useInventorySummary() {
  return useQuery({
    queryKey: queryKeys.reports.inventory(),
    queryFn: reportsApi.inventorySummary,
  })
}

export function useCustomerDebts() {
  return useQuery({
    queryKey: queryKeys.reports.debts(),
    queryFn: reportsApi.customerDebts,
  })
}

export function useProfitAndLoss(filters: ReportFilters = {}) {
  return useQuery({
    queryKey: queryKeys.reports.profitAndLoss(filters),
    queryFn: () => reportsApi.profitAndLoss(filters),
  })
}

export function useDashboard() {
  return useQuery({
    queryKey: queryKeys.reports.dashboard(),
    queryFn: reportsApi.dashboard,
  })
}
