import { expect, storageState, test, today, uniqueName, waitForHeading } from './fixtures'

test.use({ storageState: storageState('owner') })

test('expenses journey records an expense with its payment method', async ({ page, ownerApi }) => {
  const reference = uniqueName('E2E-EXP')
  await page.goto('/app/expenses/new')
  await waitForHeading(page, 'Add expense')

  await page.locator('#description').fill('E2E delivery expense')
  await page.locator('#amount').fill('2500')
  await page.locator('#category').selectOption({ label: 'E2E Transport' })
  await page.locator('#expense_date').fill(today())
  await page.locator('#payment_method').fill('bank_transfer')
  await page.locator('#reference').fill(reference)

  await page.getByRole('button', { name: 'Record expense' }).click()
  await expect(page).toHaveURL(/\/app\/expenses/)
  await expect(page.getByText('Expense recorded.')).toBeVisible()

  const response = await ownerApi.get('/api/expenses/expenses/?page_size=100')
  const data = await response.json()
  expect(data.results.some((expense: { reference: string }) => expense.reference === reference)).toBeTruthy()
})
