import { expect, storageState, test, uniqueName, waitForHeading } from './fixtures'

test.use({ storageState: storageState('owner') })

test('credit sales journey creates a sale with an outstanding balance', async ({ page, ownerApi, e2e }) => {
  const customerName = uniqueName('E2E Credit Customer')
  const customerResponse = await ownerApi.post('/api/customers/customers/', {
    data: {
      name: customerName,
      phone: `+234801${Date.now().toString().slice(-7)}${Math.floor(Math.random() * 10)}`,
      credit_limit: '100000.00',
    },
  })
  if (!customerResponse.ok()) throw new Error(await customerResponse.text())
  const customer = await customerResponse.json()

  await page.goto('/app/sales/new')
  await waitForHeading(page, 'New sale')
  await page.getByLabel('Customer (optional)').selectOption({ label: customerName })
  await page.getByLabel('Product 1').selectOption({
    label: `${e2e.owner.product_name} (${e2e.owner.product_price})`,
  })
  await page.getByLabel('Quantity').fill('3')
  await page.getByLabel('Unit price').fill('2200')
  await page.getByLabel('Notes (optional)').fill('E2E credit sale')
  await page.getByRole('button', { name: 'Record sale' }).click()

  await expect(page).toHaveURL(/\/app\/sales\/[^/]+/)
  await waitForHeading(page, 'Sale details')
  await expect(page.getByText('Balance', { exact: true })).toBeVisible()

  const saleId = page.url().split('/').pop()
  const saleResponse = await ownerApi.get(`/api/sales/sales/${saleId}/`)
  const sale = await saleResponse.json()
  expect(sale.customer).toBe(customer.id)
  expect(sale.total_amount).toBe('6600.00')
  expect(sale.paid_amount).toBe('0.00')
  expect(sale.balance_amount).toBe('6600.00')
})
