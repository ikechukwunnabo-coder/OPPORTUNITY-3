import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { PropsWithChildren } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { APIError, apiGet, apiPost, clearSession, getToken, setToken, USER_STORAGE_KEY } from '../lib/apiClient'
import type { User } from '../types/api'
import { clearOfflineData } from '../offline/store'
import { AuthContext } from './authContext'

function storedUser(): User | null {
  const value = localStorage.getItem(USER_STORAGE_KEY)
  if (!value) return null
  try {
    return JSON.parse(value) as User
  } catch {
    localStorage.removeItem(USER_STORAGE_KEY)
    return null
  }
}

export function AuthProvider({ children }: PropsWithChildren) {
  const queryClient = useQueryClient()
  const [token, setAuthToken] = useState<string | null>(() => getToken())
  const [user, setAuthUser] = useState<User | null>(() => storedUser())
  const [isHydrating, setIsHydrating] = useState(() => Boolean(getToken()))
  const previousUserId = useRef(user?.id)

  const setSession = useCallback((nextToken: string, nextUser: User) => {
    if (previousUserId.current && previousUserId.current !== nextUser.id) void clearOfflineData()
    previousUserId.current = nextUser.id
    setToken(nextToken)
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(nextUser))
    setAuthToken(nextToken)
    setAuthUser(nextUser)
    setIsHydrating(false)
  }, [])

  const refreshMe = useCallback(async (): Promise<User | null> => {
    if (!getToken()) {
      setAuthToken(null)
      setAuthUser(null)
      setIsHydrating(false)
      return null
    }
    try {
      const me = await apiGet<User>('auth/me/')
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(me))
      setAuthToken(getToken())
      setAuthUser(me)
      setIsHydrating(false)
      return me
    } catch (error) {
      if (error instanceof APIError && error.status === 0) {
        const cachedToken = getToken()
        const cachedUser = storedUser()
        setAuthToken(cachedToken)
        setAuthUser(cachedUser)
        setIsHydrating(false)
        return cachedUser
      }
      void clearSession()
      setAuthToken(null)
      setAuthUser(null)
      setIsHydrating(false)
      return null
    }
  }, [])

  const logoutMutation = useMutation({
    mutationFn: async () => {
      if (getToken()) {
        try {
          await apiPost('auth/logout/', {})
        } catch {
          return
        }
      }
    },
    onSettled: () => {
      void clearSession()
      setAuthToken(null)
      setAuthUser(null)
      setIsHydrating(false)
      queryClient.clear()
    },
  })

  useEffect(() => {
    if (getToken()) {
      void refreshMe()
    } else {
      setIsHydrating(false)
    }
  }, [refreshMe])

  useEffect(() => {
    const handleExpiry = () => {
      setAuthToken(null)
      setAuthUser(null)
      setIsHydrating(false)
      queryClient.clear()
    }
    window.addEventListener('smartbiz:session-expired', handleExpiry)
    return () => window.removeEventListener('smartbiz:session-expired', handleExpiry)
  }, [queryClient])

  const value = useMemo(
    () => ({
      token,
      user,
      isHydrating,
      setSession,
      refreshMe,
      logout: () => logoutMutation.mutateAsync(),
    }),
    [token, user, isHydrating, setSession, refreshMe, logoutMutation],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
