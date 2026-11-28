import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiGet, apiPost } from '../lib/apiClient'
import { queryKeys } from '../lib/queryClient'
import { listPath, toQueryString } from '../lib/queryParams'
import type { InventoryAdjustment, InventoryMovement, ListParams, Paginated, Product } from '../types/api'

export type AdjustmentInput = {
  product: string
  adjustment_type: string
  quantity_delta: string
  reason?: string
}

export const inventoryApi = {
  adjustments: (params: ListParams = {}) =>
    apiGet<Paginated<InventoryAdjustment>>(listPath('inventory/adjustments', params)),
  movements: (params: ListParams = {}) =>
    apiGet<Paginated<InventoryMovement>>(listPath('inventory/movements', params)),
  lowStock: () => apiGet<Product[]>('inventory/low-stock/'),
  balance: (product: string) => apiGet<{ stock_quantity: string; ledger_balance: string }>(`inventory/balance/${toQueryString({ product })}`),
  createAdjustment: (payload: AdjustmentInput) => apiPost<InventoryAdjustment>('inventory/adjustments/', payload),
  openingStock: (payload: { product: string; quantity: string; unit_cost?: string; note?: string }) =>
    apiPost<InventoryMovement>('inventory/opening-stock/', payload),
}

export function useInventoryAdjustments(params: ListParams = {}) {
  return useQuery({
    queryKey: queryKeys.inventory.adjustments(params),
    queryFn: () => inventoryApi.adjustments(params),
  })
}

export function useInventoryMovements(params: ListParams = {}) {
  return useQuery({
    queryKey: queryKeys.inventory.movements(params),
    queryFn: () => inventoryApi.movements(params),
  })
}

export function useLowStock() {
  return useQuery({
    queryKey: queryKeys.inventory.lowStock(),
    queryFn: inventoryApi.lowStock,
  })
}

export function useCreateAdjustment() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: inventoryApi.createAdjustment,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.inventory.all })
      void queryClient.invalidateQueries({ queryKey: queryKeys.products.all })
      void queryClient.invalidateQueries({ queryKey: queryKeys.reports.inventory() })
    },
  })
}

export function useCreateOpeningStock() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: inventoryApi.openingStock,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.inventory.all })
      void queryClient.invalidateQueries({ queryKey: queryKeys.products.all })
      void queryClient.invalidateQueries({ queryKey: queryKeys.reports.inventory() })
    },
  })
}
