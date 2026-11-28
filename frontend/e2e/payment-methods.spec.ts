import { expect, storageState, test, uniqueName, waitForHeading } from './fixtures'

test.use({ storageState: storageState('owner') })

test('payment methods journey records split payments on one sale', async ({ page, ownerApi, e2e }) => {
  const referenceNote = uniqueName('E2E split payments')
  await page.goto('/app/sales/new')
  await waitForHeading(page, 'New sale')

  await page.getByLabel('Product 1').selectOption({
    label: `${e2e.owner.product_name} (${e2e.owner.product_price})`,
  })
  await page.getByLabel('Quantity').fill('2')
  await page.getByLabel('Unit price').fill('3000')
  await page.getByLabel('Payment 1 amount').fill('1000')
  await page.getByLabel('Payment 1 method').selectOption('cash')
  await page.getByRole('button', { name: 'Add payment' }).click()
  await page.getByLabel('Payment 2 amount').fill('5000')
  await page.getByLabel('Payment 2 method').selectOption('bank_transfer')
  await page.getByLabel('Notes (optional)').fill(referenceNote)

  await page.getByRole('button', { name: 'Record sale' }).click()
  await expect(page).toHaveURL(/\/app\/sales\/[^/]+/)
  await waitForHeading(page, 'Sale details')

  const saleId = page.url().split('/').pop()
  const response = await ownerApi.get(`/api/sales/sales/${saleId}/`)
  const sale = await response.json()
  expect(sale.total_amount).toBe('6000.00')
  expect(sale.paid_amount).toBe('6000.00')
  expect(sale.balance_amount).toBe('0.00')

  const payments = await ownerApi.get(`/api/sales/payments/?sale=${saleId}&page_size=100`)
  expect(payments.ok()).toBeTruthy()
  const paymentData = await payments.json()
  expect(paymentData.results).toHaveLength(2)
  expect(paymentData.results.map((payment: { method: string }) => payment.method).sort()).toEqual([
    'bank_transfer',
    'cash',
  ])
})
