import { expect, storageState, test, waitForHeading } from './fixtures'

test.use({ storageState: storageState('onboarding') })

test('onboarding journey creates a business and first product', async ({ page, onboardingApi }) => {
  test.skip(test.info().project.name !== 'chromium', 'Onboarding actor is single-use per seed run')

  const existing = await onboardingApi.get('/api/businesses/me/')
  test.skip(existing.ok(), 'Onboarding actor already completed setup')

  await page.goto('/onboarding/welcome')
  await expect(page.getByRole('heading', { name: 'Set up SMARTBIZ' })).toBeVisible()
  await page.getByRole('button', { name: 'Start setup' }).click()
  await expect(page).toHaveURL(/\/onboarding\/business/)

  await page.locator('#businessName').fill('E2E Onboarded Business')
  await page.locator('#ownerName').fill('E2E Onboarded Owner')
  await page.locator('#phone').fill('+2348010008888')
  await page.locator('#email').fill('e2e.onboarded@smartbiz.local')
  await page.locator('#address').fill('12 E2E Way, Lagos')
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(page).toHaveURL(/\/onboarding\/category/)

  await page.locator('#businessType').selectOption('Fashion and textiles')
  await page.locator('#description').fill('E2E onboarding products')
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(page).toHaveURL(/\/onboarding\/currency/)

  await page.locator('#currency').selectOption('NGN')
  await page.locator('#timezone').selectOption('Africa/Lagos')
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(page).toHaveURL(/\/onboarding\/products/)

  await page.locator('#productName').fill('E2E Onboarding Product')
  await page.locator('#price').fill('4500')
  await page.locator('#stock').fill('20')
  await page.getByRole('button', { name: 'Finish setup' }).click()

  await expect(page).toHaveURL(/\/app\/dashboard/)
  await waitForHeading(page, /Good (morning|afternoon|evening)/)
  await expect(page.getByText('Your workspace is ready.')).toBeVisible()
})
