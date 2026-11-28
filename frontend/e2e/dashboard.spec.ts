import { expect, storageState, test, waitForHeading } from './fixtures'

test.use({ storageState: storageState('owner') })

test('dashboard journey loads financial metrics and recent activity', async ({ page, ownerApi }) => {
  await page.goto('/app/dashboard')
  await waitForHeading(page, /Good (morning|afternoon|evening)/)

  for (const label of ['Sales today', 'Sales this month', 'Gross profit', 'Customer debt', 'Inventory value']) {
    await expect(page.getByText(label, { exact: true })).toBeVisible()
  }
  await expect(page.getByRole('heading', { name: 'Recent activity' })).toBeVisible()

  const response = await ownerApi.get('/api/reports/dashboard/')
  expect(response.ok()).toBeTruthy()
  const data = await response.json()
  expect(data).toHaveProperty('today_sales')
  expect(data).toHaveProperty('inventory_valuation')
})
