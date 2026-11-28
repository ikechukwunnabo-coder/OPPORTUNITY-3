import { expect, storageState, test, waitForHeading } from './fixtures'

test.use({ storageState: storageState('owner') })

test('sales journey records a paid sale and shows its detail', async ({ page, ownerApi, e2e }) => {
  await page.goto('/app/sales/new')
  await waitForHeading(page, 'New sale')

  await page.getByLabel('Product 1').selectOption({
    label: `${e2e.owner.product_name} (${e2e.owner.product_price})`,
  })
  await page.getByLabel('Quantity').fill('2')
  await page.getByLabel('Unit price').fill('2600')
  await page.getByLabel('Payment 1 amount').fill('5200')
  await page.getByLabel('Payment 1 method').selectOption('pos')
  await page.getByLabel('Notes (optional)').fill('E2E paid sale')

  await page.getByRole('button', { name: 'Record sale' }).click()
  await expect(page).toHaveURL(/\/app\/sales\/[^/]+/)
  await waitForHeading(page, 'Sale details')

  const saleId = page.url().split('/').pop()
  const response = await ownerApi.get(`/api/sales/sales/${saleId}/`)
  expect(response.ok()).toBeTruthy()
  const sale = await response.json()
  expect(sale.total_amount).toBe('5200.00')
  expect(sale.paid_amount).toBe('5200.00')
  expect(sale.balance_amount).toBe('0.00')
})
