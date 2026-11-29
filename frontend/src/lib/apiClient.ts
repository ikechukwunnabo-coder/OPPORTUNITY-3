import { clearOfflineData } from '../offline/store'

export class APIError extends Error {
  readonly status: number
  readonly code: string
  readonly details: unknown

  constructor(message: string, status: number, code = 'request_failed', details: unknown = null) {
    super(message)
    this.name = 'APIError'
    this.status = status
    this.code = code
    this.details = details
  }
}

export const TOKEN_STORAGE_KEY = 'smartbiz.token'
export const USER_STORAGE_KEY = 'smartbiz.user'
export const SESSION_EXPIRED_EVENT = 'smartbiz:session-expired'

type RequestOptions = Omit<RequestInit, 'body'> & {
  body?: unknown
  skipAuth?: boolean
}

type ErrorEnvelope = {
  error?: {
    code?: string
    message?: string
    details?: unknown
  }
  detail?: unknown
}

function baseUrl(): string {
  const configured = import.meta.env.VITE_API_BASE_URL
  const value = typeof configured === 'string' && configured.trim() ? configured.trim() : '/api'
  return value.replace(/\/+$/, '')
}

export function apiUrl(path: string): string {
  return `${baseUrl()}/${path.replace(/^\/+/, '')}`
}

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_STORAGE_KEY)
}

export function setToken(token: string): void {
  localStorage.setItem(TOKEN_STORAGE_KEY, token)
}

export async function clearSession(): Promise<void> {
  localStorage.removeItem(TOKEN_STORAGE_KEY)
  localStorage.removeItem(USER_STORAGE_KEY)
  window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT))
  try {
    await clearOfflineData()
  } catch {
    return
  }
}

function parsePayload(text: string): unknown {
  if (!text) return undefined
  try {
    return JSON.parse(text) as unknown
  } catch {
    return undefined
  }
}

function fieldErrors(details: unknown): string | null {
  if (!details || typeof details !== 'object' || Array.isArray(details)) return null
  const messages = Object.values(details as Record<string, unknown>)
    .flatMap((value) => (Array.isArray(value) ? value : [value]))
    .filter((value): value is string => typeof value === 'string' && value.length > 0)
  return messages.length ? messages.join(' ') : null
}

function toAPIError(status: number, payload: unknown): APIError {
  const envelope = (payload ?? {}) as ErrorEnvelope
  const details = envelope.error?.details ?? payload
  const fallback = status === 401 ? 'Your session has expired. Please sign in again.' : 'The request could not be completed.'
  const message = envelope.error?.message ?? fieldErrors(details) ?? (typeof envelope.detail === 'string' ? envelope.detail : null) ?? fallback
  return new APIError(message, status, envelope.error?.code ?? 'request_failed', details)
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { body, skipAuth = false, headers, ...rest } = options
  const token = skipAuth ? null : getToken()
  const requestHeaders = new Headers(headers)
  requestHeaders.set('Accept', 'application/json')
  if (body !== undefined && !(body instanceof FormData)) requestHeaders.set('Content-Type', 'application/json')
  if (token) requestHeaders.set('Authorization', `Token ${token}`)

  let response: Response
  try {
    response = await fetch(apiUrl(path), {
      ...rest,
      headers: requestHeaders,
      body: body === undefined ? undefined : body instanceof FormData ? body : JSON.stringify(body),
    })
  } catch {
    throw new APIError('Unable to reach the server. Check your connection and try again.', 0, 'network_error')
  }

  const payload = parsePayload(await response.text())

  if (response.status === 401) {
    if (!skipAuth) void clearSession()
    throw toAPIError(401, payload)
  }

  if (!response.ok) throw toAPIError(response.status, payload)

  return payload as T
}

export async function apiDownload(path: string, options: Omit<RequestOptions, 'body'> = {}): Promise<Blob> {
  const { skipAuth = false, headers, ...rest } = options
  const token = skipAuth ? null : getToken()
  const requestHeaders = new Headers(headers)
  requestHeaders.set('Accept', 'application/json')
  if (token) requestHeaders.set('Authorization', `Token ${token}`)

  let response: Response
  try {
    response = await fetch(apiUrl(path), { ...rest, headers: requestHeaders })
  } catch {
    throw new APIError('Unable to reach the server. Check your connection and try again.', 0, 'network_error')
  }

  if (!response.ok) {
    const payload = parsePayload(await response.text())
    if (response.status === 401 && !skipAuth) void clearSession()
    throw toAPIError(response.status, payload)
  }
  return response.blob()
}

export function apiGet<T>(path: string, options?: RequestOptions): Promise<T> {
  return apiRequest<T>(path, { ...options, method: 'GET' })
}

export function apiPost<T>(path: string, body?: unknown, options?: RequestOptions): Promise<T> {
  return apiRequest<T>(path, { ...options, method: 'POST', body })
}

export function apiPatch<T>(path: string, body?: unknown, options?: RequestOptions): Promise<T> {
  return apiRequest<T>(path, { ...options, method: 'PATCH', body })
}

export function apiDelete<T>(path: string, options?: RequestOptions): Promise<T> {
  return apiRequest<T>(path, { ...options, method: 'DELETE' })
}

export function errorMessage(error: unknown): string {
  if (error instanceof APIError) return error.message
  if (error instanceof Error) return error.message
  return 'Something went wrong. Please try again.'
}
