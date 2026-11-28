import {
  ensureOfflineReady,
  expect,
  readPendingOperations,
  recordOfflineSale,
  storageState,
  test,
  uniqueName,
  waitForHeading,
} from './fixtures'

test.use({ storageState: storageState('owner') })

test('duplicate sync journey replays an idempotency key without creating a second sale', async ({
  context,
  page,
  ownerApi,
  e2e,
}) => {
  const note = uniqueName('E2E duplicate sync')
  await ensureOfflineReady(page)
  await context.setOffline(true)
  await recordOfflineSale(page, `${e2e.owner.product_name} (${e2e.owner.product_price})`, note)

  const operations = await readPendingOperations(page)
  const operation = operations.find((item) => item.status === 'pending')
  expect(operation).toBeDefined()

  await context.setOffline(false)
  await waitForHeading(page, 'Synchronisation status')
  await page.getByRole('button', { name: 'Sync now' }).click()
  await expect(page.getByText('Server acknowledged:', { exact: false })).toBeVisible()

  const replay = await ownerApi.post('/api/sales/sales/', { data: operation!.payload.body })
  expect(replay.ok()).toBeTruthy()

  const response = await ownerApi.get(`/api/sales/sales/?search=${encodeURIComponent(note)}&page_size=100`)
  const data = await response.json()
  expect(data.results).toHaveLength(1)
})
