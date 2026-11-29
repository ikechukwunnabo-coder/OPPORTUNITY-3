import { beforeEach, describe, expect, it } from 'vitest'
import { readFragmentToken } from './queryParams'

describe('readFragmentToken', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/verify-email')
  })

  it('reads and removes the token from the fragment', () => {
    window.history.replaceState(null, '', '/verify-email#token=secret-value')

    expect(readFragmentToken()).toBe('secret-value')
    expect(window.location.hash).toBe('')
  })

  it('preserves unrelated fragment parameters', () => {
    window.history.replaceState(null, '', '/reset-password#token=abc123&source=email')

    expect(readFragmentToken()).toBe('abc123')
    expect(window.location.hash).toBe('#source=email')
  })

  it('ignores tokens in the query string', () => {
    window.history.replaceState(null, '', '/reset-password?token=query-token')

    expect(readFragmentToken()).toBe('')
    expect(window.location.search).toBe('?token=query-token')
  })
})
