import { useEffect } from 'react'
import type { ReactNode } from 'react'
import { useBusinessSettings } from '../api/businesses'
import { useAuth } from '../auth/authContext'
import { applyBrandTheme, DEFAULT_BRAND_COLORS, readBrandColors } from '../lib/brandTheme'

function storageKeyFor(userId: string) {
  return `smartbiz.brand-theme.${userId}`
}

export function BrandThemeProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const settings = useBusinessSettings(Boolean(user))

  useEffect(() => {
    if (!user) {
      applyBrandTheme(DEFAULT_BRAND_COLORS)
      return
    }
    const cached = readBrandColors(localStorage.getItem(storageKeyFor(user.id)))
    if (cached) applyBrandTheme(cached)
  }, [user])

  useEffect(() => {
    if (!user || !settings.data) return
    const colors = {
      brand_primary_color: settings.data.brand_primary_color,
      brand_accent_color: settings.data.brand_accent_color,
    }
    if (applyBrandTheme(colors)) {
      localStorage.setItem(storageKeyFor(user.id), JSON.stringify(colors))
    }
  }, [settings.data, user])

  return <>{children}</>
}
