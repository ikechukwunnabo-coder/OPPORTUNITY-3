import { expect, test } from './fixtures'

test('registration journey creates an account and redirects to login', async ({ page }) => {
  await page.goto('/register')
  await expect(page.getByRole('heading', { name: /Create your SMARTBIZ account/ })).toBeVisible()

  const suffix = Date.now()
  await page.locator('#email').fill(`e2e-register-${suffix}@smartbiz.local`)
  await page.locator('#username').fill(`e2e-register-${suffix}`)
  await page.locator('#phone').fill('+2348010007777')
  await page.locator('#password').fill('RegisterPass123!')
  await page.locator('#confirmPassword').fill('RegisterPass123!')
  await page.getByLabel('I accept the Terms of Service.').check()
  await page.getByLabel('I accept the Privacy Policy.').check()

  await page.getByRole('button', { name: 'Create account' }).click()
  await expect(page).toHaveURL(/\/login/)
})
