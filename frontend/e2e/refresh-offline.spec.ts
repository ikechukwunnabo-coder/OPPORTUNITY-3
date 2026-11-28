import { expect, ensureOfflineReady, recordOfflineSale, storageState, test, uniqueName, waitForHeading } from './fixtures'

test.use({ storageState: storageState('owner') })

test('refresh offline journey reloads the queued operation from IndexedDB', async ({ context, page, e2e }) => {
  await ensureOfflineReady(page)
  await context.setOffline(true)
  await recordOfflineSale(page, `${e2e.owner.product_name} (${e2e.owner.product_price})`, uniqueName('E2E refresh offline'))

  await page.reload()
  await waitForHeading(page, 'Synchronisation status')
  await expect(page.getByText('Local operation queue')).toBeVisible()
  await expect(page.getByText('Key:', { exact: false }).first()).toBeVisible()
  await expect(page.getByText('Offline', { exact: true })).toBeVisible()
})
