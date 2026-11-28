# SMARTBIZ synchronisation protocol

SMARTBIZ treats the server as the source of truth and the browser as a durable staging area. Offline records are never shown as server-confirmed and are never deleted automatically.

## Local stores

Dexie.js manages an IndexedDB database named `smartbiz-offline` with these stores:

| Store | Key | Purpose |
|---|---|---|
| `businesses` | `id` | Cached business information used while offline. |
| `products` | `id` | Previously synchronised products and prices. |
| `categories` | `id` | Previously synchronised product categories. |
| `customers` | `id` | Previously synchronised customers and customers queued offline. |
| `sales` | `id` | Locally recorded sales with pending or synced state. |
| `saleItems` | `id` | Sale lines linked by `saleId`. |
| `expenses` | `id` | Locally recorded expenses with pending or synced state. |
| `inventorySnapshots` | `id` | Stock quantities captured with the product cache. |
| `pendingOperations` | `++seq` | Ordered operation queue with idempotency keys and status. |
| `syncMetadata` | `key` | Last sync time and last sync summary. |

## Operation lifecycle

1. A local sale, expense or customer is persisted to IndexedDB before any success message is displayed.
2. The operation receives a UUID `id`, a UUID `idempotencyKey`, an auto-incrementing `seq`, and status `pending`.
3. The queue is processed in `seq` order so dependent operations replay in the correct order.
4. Immediately before submission the status becomes `syncing`; this is still an unconfirmed state.
5. The operation is posted to its entity endpoint:
   - `sale` → `POST /api/sales/sales/`
   - `expense` → `POST /api/expenses/expenses/`
   - `customer` → `POST /api/customers/customers/`
6. A successful entity response supplies the server identifier and becomes the server acknowledgement. Only then is the local operation marked `synced`.
7. A server-side `SyncOperation` audit record is created at `POST /api/sync/operations/` with the same idempotency key. Replaying the same key returns the existing record instead of creating a duplicate.
8. The sync screen refreshes only after the acknowledgement has been stored.

Statuses:

| Status | Meaning | Automatic retry |
|---|---|---|
| `pending` | Saved locally and waiting for submission. | Yes |
| `syncing` | Submission in progress; not server-confirmed. | In progress |
| `synced` | Server acknowledgement received and stored. | No |
| `failed` | Temporary or session failure; original operation preserved. | Yes, with exponential backoff |
| `conflict` | Server rejected the data; explicit correction required. | No |

## Retry policy

Temporary failures are network errors, HTTP 429 and HTTP 5xx. They remain `failed` and become eligible again after `1s`, `2s`, `4s`, `8s`, `16s`, capped at `30s`. Conflicts (HTTP 400, 409 or 422) remain visible and require the user to correct the source record before choosing **Retry after correction**. HTTP 401 marks the operation as failed and requires the user to sign in again.

Sync is attempted when:

- the application starts;
- the application becomes active or the window receives focus;
- the browser reports the network is back;
- the user selects **Sync now**.

Browser Background Sync is not required for correctness. Service-worker caching serves the installed app shell; transaction durability is provided by IndexedDB.

## Conflict rules

- Stale product and stock information is detected by server validation, especially insufficient-stock responses.
- Server data is never silently overwritten by a cached product or inventory snapshot.
- The original local transaction and its payload are preserved inside the failed or conflicting operation.
- Corrected retries reuse the original idempotency key, so a retry after a partial success cannot create a duplicate.
- Unsynchronised records are never deleted by cleanup, refresh, restart or a failed sync attempt.

## Security and isolation

- The business identifier is resolved on the server from the authenticated membership; a posted business id is validated against that membership.
- An idempotency key already owned by another business returns HTTP 403.
- API requests carry the auth token from local storage and a 401 clears the local session.
- Service-worker fetch handling never caches `/api/` responses.
- Product, customer and business caches contain only data previously returned to the signed-in user.

## Manual verification

- Open the installed application offline after a previous online load.
- Record a sale, expense and customer while offline; refresh and reopen the browser; confirm records remain in the queue.
- Restore connectivity and confirm server acknowledgement appears only after a successful response.
- Interrupt a request and repeat synchronisation; confirm one server record and one idempotency key.
- Force an insufficient-stock rejection; confirm the conflict is visible and requires explicit correction.
- Check Android Chrome and iPhone Safari that the app opens offline and cached products are viewable.
