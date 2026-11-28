import { expect, storageState, test, waitForHeading } from './fixtures'

test.use({ storageState: storageState('owner') })

test('opening balance journey records opening stock from the UI', async ({ page, e2e }) => {
  await page.goto('/app/inventory/opening')
  await waitForHeading(page, 'Record opening stock')

  await page.locator('#product').selectOption({
    label: `${e2e.owner.product_name} (${e2e.owner.product_sku})`,
  })
  await page.locator('#quantity').fill('5')
  await page.locator('#unit_cost').fill('1250')
  await page.locator('#note').fill('E2E opening balance')

  await page.getByRole('button', { name: 'Record opening stock' }).click()
  await expect(page).toHaveURL(/\/app\/inventory/)
  await expect(page.getByText('Opening stock recorded.')).toBeVisible()
  await waitForHeading(page, 'Inventory overview')
})
