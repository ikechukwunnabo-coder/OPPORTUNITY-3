import {
  ensureOfflineReady,
  expect,
  recordOfflineSale,
  storageState,
  test,
  uniqueName,
  waitForHeading,
} from './fixtures'

test.use({ storageState: storageState('owner') })

test('reconnection journey syncs the offline sale when the network returns', async ({
  context,
  page,
  ownerApi,
  e2e,
}) => {
  const note = uniqueName('E2E reconnect sync')
  await ensureOfflineReady(page)
  await context.setOffline(true)
  await recordOfflineSale(page, `${e2e.owner.product_name} (${e2e.owner.product_price})`, note)

  await context.setOffline(false)
  await waitForHeading(page, 'Synchronisation status')
  await page.getByRole('button', { name: 'Sync now' }).click()
  await expect(page.getByText('Server acknowledged:', { exact: false })).toBeVisible()

  await expect
    .poll(async () => {
      const response = await ownerApi.get(`/api/sales/sales/?search=${encodeURIComponent(note)}&page_size=100`)
      const data = await response.json()
      return data.results.length
    })
    .toBe(1)
})
