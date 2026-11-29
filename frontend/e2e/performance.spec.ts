import type { Page } from '@playwright/test'
import { expect, storageState, test, waitForHeading } from './fixtures'

test.use({ storageState: storageState('owner') })

type RouteCase = {
  path: string
  heading: RegExp | string
  budget: number
}

const routes: RouteCase[] = [
  { path: '/app/dashboard', heading: /Good (morning|afternoon|evening)/, budget: 8000 },
  { path: '/app/products', heading: 'Products', budget: 8000 },
  { path: '/app/sales', heading: 'Sales', budget: 8000 },
  { path: '/app/expenses', heading: 'Expenses', budget: 8000 },
  { path: '/app/customers', heading: 'Customers', budget: 8000 },
  { path: '/app/reports', heading: 'Reports', budget: 9000 },
  { path: '/app/settings', heading: 'Settings', budget: 8000 },
]

const throttleMs = Number(process.env.PERF_THROTTLE_MS ?? 0)

async function installSyntheticMetrics(page: Page) {
  await page.addInitScript(() => {
    const target = window as Window & { __cls?: number; __inp?: number }
    target.__cls = 0
    target.__inp = 0
    try {
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          const shift = entry as PerformanceEntry & { hadRecentInput?: boolean; value: number }
          if (!shift.hadRecentInput) target.__cls = (target.__cls ?? 0) + shift.value
        }
      }).observe({ type: 'layout-shift', buffered: true })
    } catch {
      target.__cls = undefined
    }
    try {
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          const event = entry as PerformanceEntry & { duration: number }
          if (event.duration > (target.__inp ?? 0)) target.__inp = event.duration
        }
      }).observe({ type: 'event', durationThreshold: 16, buffered: true })
    } catch {
      target.__inp = undefined
    }
  })

  if (throttleMs > 0) {
    await page.route('**/api/**', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, throttleMs))
      await route.continue()
    })
  }
}

async function measure(page: Page, routeCase: RouteCase) {
  const started = Date.now()
  await page.goto(routeCase.path)
  await page.locator('main').waitFor()
  await waitForHeading(page, routeCase.heading)
  const elapsed = Date.now() - started

  const metrics = await page.evaluate(() => {
    const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming
    const paint = performance.getEntriesByType('paint')
    const largest = performance.getEntriesByType('largest-contentful-paint')
    return {
      domContentLoaded: navigation.domContentLoadedEventEnd - navigation.startTime,
      load: navigation.loadEventEnd - navigation.startTime,
      firstContentfulPaint: paint.find((entry) => entry.name === 'first-contentful-paint')?.startTime ?? null,
      largestContentfulPaint: largest.at(-1)?.startTime ?? null,
      cumulativeLayoutShift: (window as Window & { __cls?: number }).__cls ?? null,
      interactionToNextPaint: (window as Window & { __inp?: number }).__inp ?? null,
    }
  })

  expect(elapsed).toBeLessThan(routeCase.budget)
  expect(metrics.domContentLoaded).toBeLessThan(routeCase.budget * 0.6)
  expect(metrics.load).toBeLessThan(routeCase.budget)
  if (metrics.firstContentfulPaint !== null) {
    expect(metrics.firstContentfulPaint).toBeLessThan(routeCase.budget * 0.6)
  }
  if (metrics.largestContentfulPaint !== null) {
    expect(metrics.largestContentfulPaint).toBeLessThan(routeCase.budget)
  }
  if (metrics.cumulativeLayoutShift !== null) {
    expect(metrics.cumulativeLayoutShift).toBeLessThan(0.25)
  }
  if (metrics.interactionToNextPaint !== null) {
    expect(metrics.interactionToNextPaint).toBeLessThan(200)
  }
  return { elapsed, ...metrics }
}

for (const routeCase of routes) {
  test(`load budget for ${routeCase.path}`, async ({ page }) => {
    test.setTimeout(60000)
    await installSyntheticMetrics(page)
    await measure(page, routeCase)
  })
}

test('dashboard stays usable with portable API latency', async ({ page }) => {
  test.setTimeout(60000)
  test.skip(throttleMs <= 0, 'Set PERF_THROTTLE_MS to exercise the latency budget.')
  await installSyntheticMetrics(page)
  const result = await measure(page, {
    path: '/app/dashboard',
    heading: /Good (morning|afternoon|evening)/,
    budget: 12000,
  })
  expect(result.elapsed).toBeGreaterThan(0)
})

test('large dataset routes remain within budget', async ({ page }) => {
  test.skip(
    process.env.PERF_LARGE_DATA !== '1',
    'Run python manage.py seed_performance_data --force, then set PERF_LARGE_DATA=1.',
  )
  test.setTimeout(90000)
  await installSyntheticMetrics(page)
  for (const routeCase of routes.filter((route) =>
    ['/app/products', '/app/sales', '/app/customers'].includes(route.path),
  )) {
    await measure(page, { ...routeCase, budget: routeCase.budget + 4000 })
  }
})
