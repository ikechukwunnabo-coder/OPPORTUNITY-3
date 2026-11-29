import { describe, expect, it } from 'vitest'
import manifestRaw from '../public/manifest.webmanifest?raw'
import serviceWorkerRaw from '../public/sw.js?raw'
import offlineRaw from '../public/offline.html?raw'

describe('progressive web app assets', () => {
  it('exposes an installable manifest with maskable icons', () => {
    const manifest = JSON.parse(manifestRaw) as {
      id?: string
      name?: string
      short_name?: string
      start_url?: string
      display?: string
      icons?: Array<{ sizes?: string; purpose?: string }>
    }

    expect(manifest.id).toBe('/')
    expect(manifest.name).toBeTruthy()
    expect(manifest.short_name).toBeTruthy()
    expect(manifest.start_url).toBe('/')
    expect(manifest.display).toBe('standalone')
    expect(manifest.icons?.some((icon) => icon.sizes === '192x192' && icon.purpose?.includes('maskable'))).toBe(true)
    expect(manifest.icons?.some((icon) => icon.sizes === '512x512' && icon.purpose?.includes('maskable'))).toBe(true)
  })

  it('serves a versioned shell with an offline fallback and no API caching', () => {
    expect(serviceWorkerRaw).toContain("'smartbiz-shell-v2'")
    expect(serviceWorkerRaw).toContain("'smartbiz-runtime-v2'")
    expect(serviceWorkerRaw).toContain("'/offline.html'")
    expect(serviceWorkerRaw).toContain('SKIP_WAITING')
    expect(serviceWorkerRaw).toContain('/api/')
    expect(offlineRaw).toContain('Try again')
  })
})
