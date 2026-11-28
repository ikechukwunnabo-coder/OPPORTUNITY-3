import { expect, storageState, test, uniqueName, waitForHeading } from './fixtures'

test.use({ storageState: storageState('owner') })

test('product creation journey adds a product and opens its edit screen', async ({ page }) => {
  const sku = uniqueName('E2E-SKU')
  await page.goto('/app/products/new')
  await waitForHeading(page, 'Add product')

  await page.locator('#name').fill('E2E Created Product')
  await page.locator('#sku').fill(sku)
  await page.locator('#selling_price').fill('3200')
  await page.locator('#cost_price').fill('1500')
  await page.locator('#stock_quantity').fill('12')
  await page.locator('#reorder_level').fill('4')

  await page.getByRole('button', { name: 'Add product' }).click()
  await expect(page).toHaveURL(/\/app\/products\/[^/]+\/edit/)
  await waitForHeading(page, 'Edit product')
  await expect(page.locator('#sku')).toHaveValue(sku)
})
