import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiGet, apiPost } from '../lib/apiClient'
import { queryKeys } from '../lib/queryClient'
import { listPath } from '../lib/queryParams'
import type { ListParams, Paginated, Sale } from '../types/api'

export type SaleItemInput = {
  product: string
  quantity: string
  unit_price?: string
  discount_amount?: string
}

export type SalePaymentInput = {
  amount: string
  method?: string
  payment_date?: string
  reference?: string
  idempotency_key?: string
  currency?: string
}

export type SaleInput = {
  customer?: string
  sale_date?: string
  items: SaleItemInput[]
  payments?: SalePaymentInput[]
  discount_amount?: string
  tax_amount?: string
  currency?: string
  notes?: string
  reference?: string
  idempotency_key: string
}

export const salesApi = {
  list: (params: ListParams) => apiGet<Paginated<Sale>>(listPath('sales/sales', params)),
  detail: (id: string) => apiGet<Sale>(`sales/sales/${id}/`),
  create: (payload: SaleInput) => apiPost<Sale>('sales/sales/', payload),
  void: (id: string, reason: string) => apiPost<Sale>(`sales/sales/${id}/void/`, { reason }),
  receipt: (id: string) => apiGet<Sale>(`sales/sales/${id}/receipt/`),
}

export function useSales(params: ListParams) {
  return useQuery({
    queryKey: queryKeys.sales.list(params),
    queryFn: () => salesApi.list(params),
  })
}

export function useSale(id: string | undefined) {
  return useQuery({
    queryKey: queryKeys.sales.detail(id ?? ''),
    queryFn: () => salesApi.detail(id as string),
    enabled: Boolean(id),
  })
}

function useInvalidateSales() {
  const queryClient = useQueryClient()
  return () => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.sales.all })
    void queryClient.invalidateQueries({ queryKey: queryKeys.payments.all })
    void queryClient.invalidateQueries({ queryKey: queryKeys.customers.all })
    void queryClient.invalidateQueries({ queryKey: queryKeys.inventory.all })
    void queryClient.invalidateQueries({ queryKey: queryKeys.reports.all })
  }
}

export function useCreateSale() {
  const invalidate = useInvalidateSales()
  return useMutation({ mutationFn: salesApi.create, onSuccess: invalidate })
}

export function useVoidSale() {
  const invalidate = useInvalidateSales()
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) => salesApi.void(id, reason),
    onSuccess: invalidate,
  })
}
