import AxeBuilder from '@axe-core/playwright'
import { expect, storageState, test } from './fixtures'

test.use({ storageState: storageState('owner') })

const routes = [
  '/app/dashboard',
  '/app/products',
  '/app/products/new',
  '/app/inventory',
  '/app/inventory/opening',
  '/app/sales',
  '/app/sales/new',
  '/app/customers',
  '/app/suppliers',
  '/app/purchases',
  '/app/expenses',
  '/app/expenses/new',
  '/app/reports',
  '/app/synchronization',
  '/app/settings',
  '/terms',
  '/privacy',
]

for (const route of routes) {
  test(`accessibility audit passes for ${route}`, async ({ page }) => {
    test.setTimeout(60000)
    await page.goto(route)
    await page.locator('main').waitFor()
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze()
    expect(results.violations).toEqual([])
  })
}
