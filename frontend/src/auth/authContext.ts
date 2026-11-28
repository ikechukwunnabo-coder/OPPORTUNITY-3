import { createContext, useContext } from 'react'
import type { User } from '../types/api'

export type AuthContextValue = {
  token: string | null
  user: User | null
  isHydrating: boolean
  setSession: (token: string, user: User) => void
  refreshMe: () => Promise<User | null>
  logout: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside AuthProvider')
  return context
}
