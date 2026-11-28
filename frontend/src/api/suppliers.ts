import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiGet, apiPost } from '../lib/apiClient'
import { queryKeys } from '../lib/queryClient'
import { listPath } from '../lib/queryParams'
import type { ListParams, Paginated, Purchase, Supplier } from '../types/api'

export type SupplierInput = {
  name: string
  phone: string
  contact_name?: string
  email?: string
  address?: string
  payment_terms?: string
  is_active?: boolean
}

export const suppliersApi = {
  list: (params: ListParams) => apiGet<Paginated<Supplier>>(listPath('suppliers/suppliers', params)),
  balance: (id: string) => apiGet<{ balance: string; balance_amount: string; supplier: string }>(`suppliers/suppliers/${id}/balance/`),
  purchaseHistory: (id: string) => apiGet<{ purchases: Purchase[]; count: number; results: Purchase[] }>(`suppliers/suppliers/${id}/purchase-history/`),
  create: (payload: SupplierInput) => apiPost<Supplier>('suppliers/suppliers/', payload),
}

export function useSuppliers(params: ListParams) {
  return useQuery({
    queryKey: queryKeys.suppliers.list(params),
    queryFn: () => suppliersApi.list(params),
  })
}

export function useSupplierBalance(id: string | undefined) {
  return useQuery({
    queryKey: ['smartbiz', 'suppliers', 'balance', id ?? ''],
    queryFn: () => suppliersApi.balance(id as string),
    enabled: Boolean(id),
  })
}

export function useSupplierPurchaseHistory(id: string | undefined) {
  return useQuery({
    queryKey: ['smartbiz', 'suppliers', 'purchase-history', id ?? ''],
    queryFn: () => suppliersApi.purchaseHistory(id as string),
    enabled: Boolean(id),
  })
}

export function useCreateSupplier() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: suppliersApi.create,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.suppliers.all })
    },
  })
}
