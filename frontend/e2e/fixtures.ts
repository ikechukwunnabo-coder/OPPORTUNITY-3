import { readFileSync } from 'node:fs'
import path from 'node:path'
import {
  expect,
  test as base,
  type APIRequestContext,
  type Page,
  type Playwright,
} from '@playwright/test'

type ActorKey = 'owner' | 'other' | 'onboarding'

type Actor = {
  token: string
  email: string
  username: string
  user_id: string
  password: string
  business_id?: string
  business_slug?: string
  product_id?: string
  product_name?: string
  product_sku?: string
  product_price?: string
  customer_id?: string
  supplier_id?: string
  expense_category_id?: string
  sale_id?: string
}

type E2EState = Record<ActorKey, Actor>

const statePath = path.join(process.cwd(), 'e2e', '.auth', 'state.json')
const backendURL = process.env.E2E_BACKEND_URL || 'http://127.0.0.1:8001'

export function storageState(actor: ActorKey) {
  return path.join(process.cwd(), 'e2e', '.auth', `${actor}.json`)
}

function readState(): E2EState {
  return JSON.parse(readFileSync(statePath, 'utf8')) as E2EState
}

async function apiContext(playwright: Playwright, token: string) {
  return playwright.request.newContext({
    baseURL: backendURL,
    extraHTTPHeaders: { Authorization: `Token ${token}` },
  })
}

export const test = base.extend<{
  e2e: E2EState
  ownerApi: APIRequestContext
  otherApi: APIRequestContext
  onboardingApi: APIRequestContext
}>({
  e2e: async ({ playwright }, use) => {
    void playwright
    await use(readState())
  },
  ownerApi: async ({ playwright, e2e }, use) => {
    const context = await apiContext(playwright, e2e.owner.token)
    await use(context)
    await context.dispose()
  },
  otherApi: async ({ playwright, e2e }, use) => {
    const context = await apiContext(playwright, e2e.other.token)
    await use(context)
    await context.dispose()
  },
  onboardingApi: async ({ playwright, e2e }, use) => {
    const context = await apiContext(playwright, e2e.onboarding.token)
    await use(context)
    await context.dispose()
  },
})

export { expect }

export function uniqueName(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 10000)}`
}

export function today() {
  return new Date().toISOString().slice(0, 10)
}

export async function waitForHeading(page: Page, name: string | RegExp, level: number = 1) {
  await expect(page.getByRole('heading', { name, level })).toBeVisible()
}

export async function ensureOfflineReady(page: Page) {
  await page.goto('/app/dashboard')
  await waitForHeading(page, /Good (morning|afternoon|evening)/)
  await page.goto('/app/sales/new')
  await waitForHeading(page, 'New sale')
  await expect.poll(async () => page.getByLabel('Product 1').locator('option').count()).toBeGreaterThan(1)
  await expect.poll(async () => cachedStoreCount(page, 'products')).toBeGreaterThan(0)
  await page.reload()
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller))
  await waitForHeading(page, 'New sale')
  await expect.poll(async () => page.getByLabel('Product 1').locator('option').count()).toBeGreaterThan(1)
}

export async function recordOfflineSale(page: Page, productLabel: string, note: string) {
  await page.goto('/app/sales/new')
  await waitForHeading(page, 'New sale')
  await page.getByLabel('Product 1').selectOption({ label: productLabel })
  await page.getByLabel('Quantity').fill('1')
  await page.getByLabel('Unit price').fill('1000')
  await page.getByLabel('Payment 1 amount').fill('1000')
  await page.getByLabel('Notes (optional)').fill(note)
  await page.getByRole('button', { name: 'Record sale' }).click()
  await expect(page).toHaveURL(/\/app\/synchronization/)
  await expect(page.getByText('Local operation queue')).toBeVisible()
}

export async function cachedStoreCount(page: Page, storeName: string) {
  return page.evaluate(async (name) => {
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('smartbiz-offline')
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error)
    })
    const transaction = database.transaction(name, 'readonly')
    const count = await new Promise<number>((resolve, reject) => {
      const request = transaction.objectStore(name).count()
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error)
    })
    database.close()
    return count
  }, storeName)
}

export async function readPendingOperations(page: Page) {
  return page.evaluate(async () => {
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('smartbiz-offline')
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error)
    })
    const transaction = database.transaction('pendingOperations', 'readonly')
    const operations = await new Promise<
      Array<{
        id: string
        status: string
        idempotencyKey: string
        payload: { body: Record<string, unknown> }
      }>
    >((resolve, reject) => {
      const request = transaction.objectStore('pendingOperations').getAll()
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error)
    })
    database.close()
    return operations
  })
}

export async function injectPendingOperation(page: Page, operation: Record<string, unknown>) {
  await page.evaluate(async (value) => {
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('smartbiz-offline')
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error)
    })
    const transaction = database.transaction('pendingOperations', 'readwrite')
    transaction.objectStore('pendingOperations').add(value)
    await new Promise<void>((resolve, reject) => {
      transaction.oncomplete = () => resolve()
      transaction.onerror = () => reject(transaction.error)
    })
    database.close()
  }, operation)
}
