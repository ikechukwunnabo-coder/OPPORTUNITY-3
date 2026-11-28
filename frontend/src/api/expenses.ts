import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiGet, apiPatch, apiPost } from '../lib/apiClient'
import { queryKeys } from '../lib/queryClient'
import { listPath } from '../lib/queryParams'
import type { Expense, ExpenseCategory, ListParams, Paginated } from '../types/api'

export type ExpenseInput = {
  description: string
  amount: string
  category?: string
  currency?: string
  expense_date?: string
  payment_method?: string
  reference?: string
}

export const expensesApi = {
  list: (params: ListParams) => apiGet<Paginated<Expense>>(listPath('expenses/expenses', params)),
  categories: () => apiGet<Paginated<ExpenseCategory>>('expenses/categories/?page_size=200'),
  create: (payload: ExpenseInput) => apiPost<Expense>('expenses/expenses/', payload),
  update: (id: string, payload: Partial<ExpenseInput>) => apiPatch<Expense>(`expenses/expenses/${id}/`, payload),
}

export function useExpenses(params: ListParams) {
  return useQuery({
    queryKey: queryKeys.expenses.list(params),
    queryFn: () => expensesApi.list(params),
  })
}

export function useExpenseCategories() {
  return useQuery({
    queryKey: queryKeys.expenses.categories(),
    queryFn: expensesApi.categories,
  })
}

function useInvalidateExpenses() {
  const queryClient = useQueryClient()
  return () => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.expenses.all })
    void queryClient.invalidateQueries({ queryKey: queryKeys.reports.all })
  }
}

export function useCreateExpense() {
  const invalidate = useInvalidateExpenses()
  return useMutation({ mutationFn: expensesApi.create, onSuccess: invalidate })
}

export function useUpdateExpense() {
  const invalidate = useInvalidateExpenses()
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<ExpenseInput> }) =>
      expensesApi.update(id, payload),
    onSuccess: invalidate,
  })
}
