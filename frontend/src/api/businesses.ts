import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiGet, apiPatch, apiPost } from '../lib/apiClient'
import { queryKeys } from '../lib/queryClient'
import { cacheBusiness } from '../offline/store'
import type { Business, BusinessSettings, SubscriptionStatus } from '../types/api'

export type BusinessRegisterInput = {
  name: string
  currency?: string
  timezone?: string
  business_type?: string
  email?: string
  phone?: string
  address?: string
}
export type BusinessUpdateInput = Partial<Business>
export type BusinessSettingsInput = Partial<BusinessSettings & { currency?: string; timezone?: string }>

export const businessesApi = {
  register: (payload: BusinessRegisterInput) => apiPost<Business>('businesses/register/', payload),
  me: async () => {
    const business = await apiGet<Business>('businesses/me/')
    if (business?.id) void cacheBusiness(business).catch(() => undefined)
    return business
  },
  settings: () => apiGet<BusinessSettings>('businesses/settings/'),
  subscriptionStatus: () => apiGet<SubscriptionStatus>('businesses/subscription/status/'),
  update: (payload: BusinessUpdateInput) => apiPatch<Business>('businesses/me/', payload),
  updateSettings: (payload: BusinessSettingsInput) => apiPatch<BusinessSettings>('businesses/settings/', payload),
}

export function useBusiness() {
  return useQuery({ queryKey: queryKeys.businesses.me(), queryFn: businessesApi.me })
}

export function useBusinessSettings(enabled = true) {
  return useQuery({
    queryKey: queryKeys.businesses.settings(),
    queryFn: businessesApi.settings,
    enabled,
  })
}

export function useSubscriptionStatus() {
  return useQuery({
    queryKey: queryKeys.businesses.subscription(),
    queryFn: businessesApi.subscriptionStatus,
  })
}

export function useRegisterBusiness() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: businessesApi.register,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.businesses.all })
    },
  })
}

export function useUpdateBusiness() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: businessesApi.update,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.businesses.all })
    },
  })
}

export function useUpdateBusinessSettings() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: businessesApi.updateSettings,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.businesses.all })
    },
  })
}
