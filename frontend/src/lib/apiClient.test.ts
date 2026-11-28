import { beforeEach, describe, expect, it, vi } from 'vitest'
import { APIError, apiGet, clearSession, getToken, SESSION_EXPIRED_EVENT, setToken } from './apiClient'

function response(status: number, payload: unknown) {
  return {
    status,
    ok: status >= 200 && status < 300,
    headers: new Headers({ 'Content-Type': 'application/json' }),
    text: async () => JSON.stringify(payload),
  }
}

describe('apiClient', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('uses the backend error envelope', async () => {
    vi.mocked(fetch).mockResolvedValueOnce(
      response(400, { error: { code: 'validation_error', message: 'Invalid details.', details: { email: 'Bad email' } } }) as Response,
    )

    await expect(apiGet('auth/me/')).rejects.toMatchObject({
      name: 'APIError',
      status: 400,
      code: 'validation_error',
      message: 'Invalid details.',
    })
  })

  it('clears the session and announces expiry on 401', async () => {
    setToken('old-token')
    const listener = vi.fn()
    window.addEventListener(SESSION_EXPIRED_EVENT, listener)
    vi.mocked(fetch).mockResolvedValueOnce(response(401, { error: { message: 'Expired.' } }) as Response)

    await expect(apiGet('auth/me/')).rejects.toBeInstanceOf(APIError)
    expect(getToken()).toBeNull()
    expect(listener).toHaveBeenCalledTimes(1)

    window.removeEventListener(SESSION_EXPIRED_EVENT, listener)
  })

  it('clears stored credentials', () => {
    setToken('token')
    clearSession()
    expect(getToken()).toBeNull()
  })
})
