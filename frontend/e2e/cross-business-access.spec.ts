import { expect, test } from './fixtures'

test('cross-business access journey blocks foreign records', async ({ ownerApi, otherApi, e2e }) => {
  const ownerProduct = await otherApi.get(`/api/products/products/${e2e.owner.product_id}/`)
  expect(ownerProduct.status()).toBe(404)

  const otherProduct = await ownerApi.get(`/api/products/products/${e2e.other.product_id}/`)
  expect(otherProduct.status()).toBe(404)

  const audit = await otherApi.get('/api/audit/logs/?page_size=100')
  expect(audit.ok()).toBeTruthy()
  const data = await audit.json()
  expect(
    data.results.some(
      (entry: { business?: string }) => entry.business === e2e.owner.business_id,
    ),
  ).toBeFalsy()
})
