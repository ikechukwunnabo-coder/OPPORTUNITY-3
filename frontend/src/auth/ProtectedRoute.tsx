import type { PropsWithChildren } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { StateBlock } from '../components/ui'
import { useAuth } from './authContext'

export function ProtectedRoute({ children }: PropsWithChildren) {
  const { token, isHydrating } = useAuth()
  const location = useLocation()

  if (!token) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  if (isHydrating) {
    return <StateBlock variant="loading" title="Restoring your session" description="Checking your account details." />
  }
  return <>{children ?? <Outlet />}</>
}
