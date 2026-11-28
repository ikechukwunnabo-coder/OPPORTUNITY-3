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
