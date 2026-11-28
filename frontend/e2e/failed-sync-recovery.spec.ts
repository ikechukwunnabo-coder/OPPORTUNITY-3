import { expect, injectPendingOperation, storageState, test, uniqueName, waitForHeading } from './fixtures'

test.use({ storageState: storageState('owner') })

test('failed sync recovery retries a failed operation successfully', async ({ page, ownerApi, e2e }) => {
  await page.goto('/app/dashboard')
  await waitForHeading(page, /Good (morning|afternoon|evening)/)

  const note = uniqueName('E2E failed sync recovery')
  const key = `e2e-failed-${Date.now()}`
  const seq = Date.now()
  const now = new Date().toISOString()
  const nextAttemptAt = new Date(Date.now() + 60_000).toISOString()
  const operation = {
    seq,
    id: `local-${key}`,
    businessId: e2e.owner.business_id,
    entityType: 'sale',
    entityId: `local-${key}`,
    operation: 'create',
    idempotencyKey: key,
    payload: {
      body: {
        customer: undefined,
        items: [{ product: e2e.owner.product_id, quantity: '1', unit_price: '1000' }],
        payments: [{ amount: '1000', method: 'cash', idempotency_key: `${key}-payment-0` }],
        discount_amount: '0',
        tax_amount: '0',
        currency: 'NGN',
        notes: note,
        reference: `E2E-${key.slice(-8).toUpperCase()}`,
        idempotency_key: key,
      },
    },
    status: 'failed',
    attempts: 1,
    createdAt: now,
    updatedAt: now,
    nextAttemptAt,
    lastError: 'E2E injected failure',
  }

  await injectPendingOperation(page, operation)
  await page.goto('/app/synchronization')
  await waitForHeading(page, 'Synchronisation status')
  await expect(page.getByText(`Key: ${key}`)).toBeVisible()
  await expect(page.getByText('failed', { exact: true })).toBeVisible()

  await page.getByRole('button', { name: 'Retry now' }).click()
  await expect(page.getByText('Server acknowledged:', { exact: false })).toBeVisible()

  const response = await ownerApi.get(`/api/sales/sales/?search=${encodeURIComponent(note)}&page_size=100`)
  const data = await response.json()
  expect(data.results).toHaveLength(1)
})
