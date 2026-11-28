import { expect, storageState, test, waitForHeading } from './fixtures'

test.use({ storageState: storageState('owner') })

test('page load performance stays within the release budget', async ({ page }) => {
  const started = Date.now()
  await page.goto('/app/dashboard')
  await page.locator('main').waitFor()
  await waitForHeading(page, /Good (morning|afternoon|evening)/)
  const elapsed = Date.now() - started

  const metrics = await page.evaluate(() => {
    const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming
    return {
      domContentLoaded: navigation.domContentLoadedEventEnd - navigation.startTime,
      load: navigation.loadEventEnd - navigation.startTime,
    }
  })

  expect(elapsed).toBeLessThan(5000)
  expect(metrics.domContentLoaded).toBeLessThan(3000)
  expect(metrics.load).toBeLessThan(5000)
})
