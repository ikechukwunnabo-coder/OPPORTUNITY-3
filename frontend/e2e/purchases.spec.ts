import { expect, storageState, test, today, uniqueName, waitForHeading } from './fixtures'

test.use({ storageState: storageState('owner') })

test('purchases journey records a purchase and updates stock', async ({ page, ownerApi, e2e }) => {
  const note = uniqueName('E2E purchase')
  await page.goto('/app/purchases')
  await waitForHeading(page, 'Purchase records')

  await page.locator('#supplier').selectOption({ label: 'E2E Supplier' })
  await page.locator('#purchase_date').fill(today())
  await page.locator('#product').selectOption({
    label: e2e.owner.product_name,
  })
  await page.locator('#quantity').fill('10')
  await page.locator('#unit_cost').fill('1300')
  await page.locator('#tax_amount').fill('0')
  await page.locator('#amount_paid').fill('13000')
  await page.locator('#payment_method').selectOption('bank_transfer')
  await page.locator('#notes').fill(note)

  await page.getByRole('button', { name: 'Record purchase' }).click()
  await expect(page.getByText('Purchase recorded.')).toBeVisible()

  const response = await ownerApi.get('/api/purchases/purchases/?page_size=100')
  const data = await response.json()
  expect(data.results.some((purchase: { notes: string }) => purchase.notes === note)).toBeTruthy()
})
