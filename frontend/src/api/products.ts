import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiGet, apiPatch, apiPost } from '../lib/apiClient'
import { queryKeys } from '../lib/queryClient'
import { listPath } from '../lib/queryParams'
import { cacheCategories, cacheProducts } from '../offline/store'
import type { ListParams, Paginated, Product, ProductCategory } from '../types/api'

export type ProductInput = {
  name: string
  category?: string
  sku?: string
  barcode?: string
  description?: string
  unit?: string
  selling_price: string
  cost_price?: string
  stock_quantity: string
  reorder_level?: string
  track_inventory?: boolean
  is_active?: boolean
}

export const productsApi = {
  list: async (params: ListParams) => {
    const result = await apiGet<Paginated<Product>>(listPath('products/products', params))
    if (result.results?.length) void cacheProducts(result.results[0].business, result.results).catch(() => undefined)
    return result
  },
  detail: (id: string) => apiGet<Product>(`products/products/${id}/`),
  categories: async () => {
    const result = await apiGet<Paginated<ProductCategory>>('products/categories/?page_size=200')
    if (result.results?.length) void cacheCategories(result.results[0].business, result.results).catch(() => undefined)
    return result
  },
  create: (payload: ProductInput) => apiPost<Product>('products/products/', payload),
  update: (id: string, payload: Partial<ProductInput>) => apiPatch<Product>(`products/products/${id}/`, payload),
}

export function useProducts(params: ListParams) {
  return useQuery({
    queryKey: queryKeys.products.list(params),
    queryFn: () => productsApi.list(params),
  })
}

export function useProduct(id: string | undefined) {
  return useQuery({
    queryKey: queryKeys.products.detail(id ?? ''),
    queryFn: () => productsApi.detail(id as string),
    enabled: Boolean(id),
  })
}

export function useProductCategories() {
  return useQuery({
    queryKey: queryKeys.products.categories(),
    queryFn: productsApi.categories,
  })
}

function useInvalidateProducts() {
  const queryClient = useQueryClient()
  return () => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.products.all })
    void queryClient.invalidateQueries({ queryKey: queryKeys.inventory.all })
    void queryClient.invalidateQueries({ queryKey: queryKeys.reports.inventory() })
  }
}

export function useCreateProduct() {
  const invalidate = useInvalidateProducts()
  return useMutation({ mutationFn: productsApi.create, onSuccess: invalidate })
}

export function useUpdateProduct() {
  const invalidate = useInvalidateProducts()
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<ProductInput> }) =>
      productsApi.update(id, payload),
    onSuccess: invalidate,
  })
}
