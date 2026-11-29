const SHELL_CACHE = 'smartbiz-shell-v2'
const RUNTIME_CACHE = 'smartbiz-runtime-v2'
const APP_SHELL = [
  '/',
  '/index.html',
  '/offline.html',
  '/manifest.webmanifest',
  '/icons/smartbiz-icon.svg',
  '/icons/smartbiz-icon-192.png',
  '/icons/smartbiz-icon-512.png',
]

const OFFLINE_RESPONSE = new Response(
  '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>SMARTBIZ is offline</title></head><body style="font-family:system-ui,sans-serif;padding:2rem"><h1>You are offline</h1><p>Open the app once while online so its offline copy can finish installing, then try again.</p></body></html>',
  { headers: { 'Content-Type': 'text/html; charset=utf-8' } },
)

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== SHELL_CACHE && key !== RUNTIME_CACHE)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  )
})

async function navigationResponse(request) {
  try {
    const response = await fetch(request)
    if (response && response.ok) {
      const cache = await caches.open(SHELL_CACHE)
      await cache.put('/index.html', response.clone())
    }
    return response
  } catch {
    return (
      (await caches.match('/index.html', { cacheName: SHELL_CACHE })) ??
      (await caches.match('/', { cacheName: SHELL_CACHE })) ??
      (await caches.match('/offline.html', { cacheName: SHELL_CACHE })) ??
      OFFLINE_RESPONSE.clone()
    )
  }
}

async function staticResponse(request) {
  const cached = await caches.match(request)
  if (cached) return cached
  try {
    const response = await fetch(request)
    if (response && response.ok) {
      const cache = await caches.open(RUNTIME_CACHE)
      await cache.put(request, response.clone())
    }
    return response
  } catch {
    return Response.error()
  }
}

self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET') return

  const url = new URL(request.url)
  if (url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return

  if (request.mode === 'navigate') {
    event.respondWith(navigationResponse(request))
    return
  }

  event.respondWith(staticResponse(request))
})

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting()
})
