import { expect, ensureOfflineReady, recordOfflineSale, storageState, test, uniqueName } from './fixtures'

test.use({ storageState: storageState('owner') })

test('offline transaction journey queues a sale for later sync', async ({ context, page, e2e }) => {
  const note = uniqueName('E2E offline sale')
  await ensureOfflineReady(page)
  await context.setOffline(true)
  await recordOfflineSale(page, `${e2e.owner.product_name} (${e2e.owner.product_price})`, note)
  await expect(page.getByText('Sale saved on this device. It is pending synchronisation.')).toBeVisible()
  await expect(page.getByText('Key:', { exact: false }).first()).toBeVisible()
})
