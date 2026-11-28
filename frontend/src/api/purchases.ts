import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiGet, apiPost } from '../lib/apiClient'
import { queryKeys } from '../lib/queryClient'
import { listPath } from '../lib/queryParams'
import type { ListParams, Paginated, Purchase } from '../types/api'

export type PurchaseItemInput = { product: string; quantity: string; unit_cost: string }
export type PurchasePaymentInput = {
  amount: string
  method?: string
  payment_date?: string
  reference?: string
  idempotency_key?: string
  currency?: string
}

export type PurchaseInput = {
  supplier?: string
  purchase_date?: string
  items: PurchaseItemInput[]
  payments?: PurchasePaymentInput[]
  tax_amount?: string
  currency?: string
  notes?: string
  reference?: string
  idempotency_key: string
}

export const purchasesApi = {
  list: (params: ListParams) => apiGet<Paginated<Purchase>>(listPath('purchases/purchases', params)),
  detail: (id: string) => apiGet<Purchase>(`purchases/purchases/${id}/`),
  create: (payload: PurchaseInput) => apiPost<Purchase>('purchases/purchases/', payload),
}

export function usePurchases(params: ListParams) {
  return useQuery({
    queryKey: queryKeys.purchases.list(params),
    queryFn: () => purchasesApi.list(params),
  })
}

export function useCreatePurchase() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: purchasesApi.create,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.purchases.all })
      void queryClient.invalidateQueries({ queryKey: queryKeys.inventory.all })
      void queryClient.invalidateQueries({ queryKey: queryKeys.products.all })
      void queryClient.invalidateQueries({ queryKey: queryKeys.payments.all })
      void queryClient.invalidateQueries({ queryKey: queryKeys.reports.all })
    },
  })
}
