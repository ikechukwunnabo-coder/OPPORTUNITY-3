import { expect, storageState, test, today, uniqueName, waitForHeading } from './fixtures'

test.use({ storageState: storageState('owner') })

test('debt repayment journey records a repayment against customer debt', async ({ page, ownerApi, e2e }) => {
  const customerId = e2e.owner.customer_id
  const beforeResponse = await ownerApi.get(`/api/customers/customers/${customerId}/balance/`)
  expect(beforeResponse.ok()).toBeTruthy()
  const before = Number((await beforeResponse.json()).balance_amount)
  const amount = Math.min(1000, before)
  expect(amount).toBeGreaterThan(0)

  await page.goto(`/app/customers/${customerId}`)
  await waitForHeading(page, 'Customer profile')
  await expect(page.getByRole('heading', { name: 'Record repayment' })).toBeVisible()

  await page.locator('#amount').fill(amount.toFixed(2))
  await page.locator('#payment_date').fill(today())
  await page.locator('#method').selectOption('cash')
  await page.locator('#reference').fill(uniqueName('E2E-REPAY'))

  await page.getByRole('button', { name: 'Record repayment' }).click()
  await expect(page.getByText('Repayment recorded.')).toBeVisible()

  await expect
    .poll(async () => {
      const response = await ownerApi.get(`/api/customers/customers/${customerId}/balance/`)
      const data = await response.json()
      return Number(data.balance_amount)
    })
    .toBe(before - amount)
})
