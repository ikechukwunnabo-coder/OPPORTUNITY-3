import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiGet, apiPatch, apiPost } from '../lib/apiClient'
import { queryKeys } from '../lib/queryClient'
import { listPath } from '../lib/queryParams'
import { cacheCustomers } from '../offline/store'
import type { Customer, CustomerBalance, CustomerHistory, ListParams, Paginated } from '../types/api'

export type CustomerInput = {
  name: string
  phone: string
  email?: string
  address?: string
  credit_limit?: string
  is_active?: boolean
}

export type RepaymentInput = {
  amount: string
  direction?: string
  method?: string
  payment_date?: string
  reference?: string
  idempotency_key: string
  currency?: string
}

export const customersApi = {
  list: async (params: ListParams) => {
    const result = await apiGet<Paginated<Customer>>(listPath('customers/customers', params))
    if (result.results?.length) void cacheCustomers(result.results[0].business, result.results).catch(() => undefined)
    return result
  },
  detail: (id: string) => apiGet<Customer>(`customers/customers/${id}/`),
  balance: (id: string) => apiGet<CustomerBalance>(`customers/customers/${id}/balance/`),
  history: (id: string) => apiGet<CustomerHistory>(`customers/customers/${id}/history/`),
  create: (payload: CustomerInput) => apiPost<Customer>('customers/customers/', payload),
  update: (id: string, payload: Partial<CustomerInput>) => apiPatch<Customer>(`customers/customers/${id}/`, payload),
  repay: (id: string, payload: RepaymentInput) =>
    apiPost(`customers/customers/${id}/repayments/`, payload),
}

export function useCustomers(params: ListParams) {
  return useQuery({
    queryKey: queryKeys.customers.list(params),
    queryFn: () => customersApi.list(params),
  })
}

export function useCustomer(id: string | undefined) {
  return useQuery({
    queryKey: queryKeys.customers.detail(id ?? ''),
    queryFn: () => customersApi.detail(id as string),
    enabled: Boolean(id),
  })
}

export function useCustomerBalance(id: string | undefined) {
  return useQuery({
    queryKey: queryKeys.customers.balance(id ?? ''),
    queryFn: () => customersApi.balance(id as string),
    enabled: Boolean(id),
  })
}

export function useCustomerHistory(id: string | undefined) {
  return useQuery({
    queryKey: queryKeys.customers.history(id ?? ''),
    queryFn: () => customersApi.history(id as string),
    enabled: Boolean(id),
  })
}

function useInvalidateCustomers() {
  const queryClient = useQueryClient()
  return () => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.customers.all })
    void queryClient.invalidateQueries({ queryKey: queryKeys.payments.all })
    void queryClient.invalidateQueries({ queryKey: queryKeys.reports.all })
  }
}

export function useCreateCustomer() {
  const invalidate = useInvalidateCustomers()
  return useMutation({ mutationFn: customersApi.create, onSuccess: invalidate })
}

export function useUpdateCustomer() {
  const invalidate = useInvalidateCustomers()
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<CustomerInput> }) =>
      customersApi.update(id, payload),
    onSuccess: invalidate,
  })
}

export function useRecordRepayment() {
  const invalidate = useInvalidateCustomers()
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: RepaymentInput }) => customersApi.repay(id, payload),
    onSuccess: invalidate,
  })
}
