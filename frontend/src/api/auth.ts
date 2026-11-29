import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '../auth/authContext'
import { apiGet, apiPatch, apiPost } from '../lib/apiClient'
import { queryKeys } from '../lib/queryClient'
import type { LoginResponse, User } from '../types/api'

export type LoginInput = { email: string; password: string }
export type RegisterInput = {
  email: string
  username: string
  password: string
  phone?: string
  accept_terms: boolean
  accept_privacy: boolean
}

export type PrivacyExport = {
  generated_at: string
  user: User
  businesses: Array<{
    id: string
    name: string
    slug: string
    email: string
    phone: string
    currency: string
    timezone: string
  }>
  memberships: Array<{ business: string; business_name: string; role: string; is_active: boolean }>
  subscriptions: Array<{
    business: string
    plan: string
    status: string
    starts_at: string
    expires_at: string | null
  }>
  settings: Array<Record<string, string | boolean>>
  audit_events: Array<{ action: string; entity_type: string; created_at: string }>
  note: string
}
export type PasswordResetInput = { email: string }
export type PasswordConfirmInput = { token: string; new_password: string }
export type VerifyEmailInput = { token: string }
export type UpdateProfileInput = { email?: string; username?: string; phone?: string }

export const authApi = {
  login: (payload: LoginInput) => apiPost<LoginResponse>('auth/login/', payload),
  register: (payload: RegisterInput) => apiPost<User>('auth/register/', payload),
  logout: () => apiPost('auth/logout/', {}),
  me: () => apiGet<User>('auth/me/'),
  requestPasswordReset: (payload: PasswordResetInput) => apiPost('auth/password-reset/', payload),
  confirmPasswordReset: (payload: PasswordConfirmInput) => apiPost('auth/password-reset-confirm/', payload),
  verifyEmail: (payload: VerifyEmailInput) => apiPost<User>('auth/verify-email/', payload),
  updateProfile: (payload: UpdateProfileInput) => apiPatch<User>('auth/me/', payload),
  exportPrivacyData: () => apiGet<PrivacyExport>('auth/privacy/export/'),
  anonymise: () => apiPost<{ detail: string }>('auth/privacy/anonymise/', {}),
}

export function useLogin() {
  const { setSession } = useAuth()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: authApi.login,
    onSuccess: (response) => {
      setSession(response.token, response.user)
      queryClient.setQueryData(queryKeys.auth.me(), response.user)
    },
  })
}

export function useRegister() {
  return useMutation({ mutationFn: authApi.register })
}

export function usePasswordResetRequest() {
  return useMutation({ mutationFn: authApi.requestPasswordReset })
}

export function usePasswordResetConfirm() {
  return useMutation({ mutationFn: authApi.confirmPasswordReset })
}

export function useVerifyEmail() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: authApi.verifyEmail,
    onSuccess: (user) => {
      queryClient.setQueryData(queryKeys.auth.me(), user)
    },
  })
}

export function useUpdateProfile() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: authApi.updateProfile,
    onSuccess: (user) => {
      queryClient.setQueryData(queryKeys.auth.me(), user)
    },
  })
}

export function usePrivacyExport() {
  return useMutation({ mutationFn: authApi.exportPrivacyData })
}

export function useAnonymiseAccount() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: authApi.anonymise,
    onSuccess: () => {
      queryClient.clear()
    },
  })
}
