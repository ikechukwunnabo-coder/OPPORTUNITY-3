export type OnboardingSetup = {
  businessName?: string
  ownerName?: string
  phone?: string
  email?: string
  address?: string
  businessType?: string
  description?: string
  currency?: string
  timezone?: string
}

const STORAGE_KEY = 'smartbiz.onboarding'

export function readSetup(): OnboardingSetup {
  try {
    const value = sessionStorage.getItem(STORAGE_KEY)
    return value ? (JSON.parse(value) as OnboardingSetup) : {}
  } catch {
    return {}
  }
}

export function writeSetup(patch: OnboardingSetup): OnboardingSetup {
  const next = { ...readSetup(), ...patch }
  sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  return next
}

export function clearSetup(): void {
  sessionStorage.removeItem(STORAGE_KEY)
}
