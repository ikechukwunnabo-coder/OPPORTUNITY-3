import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiGet, apiPost } from '../lib/apiClient'
import { queryKeys } from '../lib/queryClient'
import { listPath } from '../lib/queryParams'
import type { ListParams, Paginated, Payment } from '../types/api'

export type PaymentInput = {
  payment_type: string
  amount: string
  direction?: string
  method?: string
  payment_date?: string
  sale?: string
  purchase?: string
  customer?: string
  supplier?: string
  reference?: string
  idempotency_key: string
  currency?: string
}

export const paymentsApi = {
  list: (params: ListParams) => apiGet<Paginated<Payment>>(listPath('sales/payments', params)),
  create: (payload: PaymentInput) => apiPost<Payment>('sales/payments/', payload),
}

export function usePayments(params: ListParams) {
  return useQuery({
    queryKey: queryKeys.payments.list(params),
    queryFn: () => paymentsApi.list(params),
  })
}

export function useRecordPayment() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: paymentsApi.create,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.payments.all })
      void queryClient.invalidateQueries({ queryKey: queryKeys.sales.all })
      void queryClient.invalidateQueries({ queryKey: queryKeys.customers.all })
      void queryClient.invalidateQueries({ queryKey: queryKeys.reports.all })
    },
  })
}
