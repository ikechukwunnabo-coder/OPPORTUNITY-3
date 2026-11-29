import { expect, storageState, test, today, waitForHeading } from './fixtures'

test.use({ storageState: storageState('owner') })

test('CSV export journey downloads the filtered sales report', async ({ page }) => {
  await page.goto('/app/reports')
  await waitForHeading(page, 'Reports')

  await page.locator('#date_from').fill(today())
  await page.locator('#date_to').fill(today())
  await page.getByRole('button', { name: 'Apply' }).click()

  const downloadPromise = page.waitForEvent('download')
  const toastPromise = expect(page.getByText('Sales CSV downloaded.')).toBeVisible()
  await page.getByRole('button', { name: 'Export sales CSV' }).click()
  const [download] = await Promise.all([downloadPromise, toastPromise])

  expect(download.suggestedFilename()).toMatch(/^smartbiz-sales-.*\.csv$/)
})
