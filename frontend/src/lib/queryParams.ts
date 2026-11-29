import type { ListParams } from '../types/api'

export function toQueryString(params: Record<string, string | number | boolean | undefined | null>): string {
  const search = new URLSearchParams()
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') search.set(key, String(value))
  })
  const query = search.toString()
  return query ? `?${query}` : ''
}

export function listPath(path: string, params: ListParams = {}): string {
  return `${path}/${toQueryString(params)}`
}

export function readFragmentToken(key = 'token'): string {
  if (typeof window === 'undefined') return ''
  const params = new URLSearchParams(window.location.hash.replace(/^#/, ''))
  const value = params.get(key) ?? ''
  if (!value) return ''
  params.delete(key)
  const remaining = params.toString()
  const hash = remaining ? `#${remaining}` : ''
  window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}${hash}`)
  return value
}
