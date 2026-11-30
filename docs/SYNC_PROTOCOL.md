# SMARTBIZ synchronisation protocol

SMARTBIZ treats the server as the source of truth and the browser as a durable staging area. Offline records are never shown as server-confirmed and are never deleted automatically.

Current state — per-business brand color settings (`c1757f2`, 2026-11-30) on top of UI/UX polish and Phase 8 closure; CI run `46380894935` passed all four jobs. The UI/UX polish and brand color changes did not alter the sync protocol, so offline stock version/freshness metadata, local shadow stock, oversell guard, stale-sale conflict detection, conflict UI and `SYNC-02` startup recovery with bounded retries remain verified (frontend `10` files / `63` tests; CI E2E `124` passed / `8` skipped). The manual verification steps below remain NOT executed.

## Local stores

Dexie.js manages an IndexedDB database named `smartbiz-offline` with these stores:

| Store | Key | Purpose |
|---|---|---|
| `businesses` | `id` | Cached business information used while offline. |
| `products` | `id` | Previously synchronised products and prices with `stockVersion` and `stockCapturedAt` freshness metadata. |
| `categories` | `id` | Previously synchronised product categories. |
| `customers` | `id` | Previously synchronised customers and customers queued offline. |
| `sales` | `id` | Locally recorded sales with pending or synced state. |
| `saleItems` | `id` | Sale lines linked by `saleId`. |
| `expenses` | `id` | Locally recorded expenses with pending or synced state. |
| `inventorySnapshots` | `id` | Stock quantities captured with the product cache, including captured version, freshness and local shadow quantity. |
| `pendingOperations` | `++seq` | Ordered operation queue with idempotency keys, status, attempt count and next-attempt time. |
| `syncMetadata` | `key` | Last sync time and last sync summary. |

## Operation lifecycle

1. A local sale, expense or customer is persisted to IndexedDB before any success message is displayed.
2. The operation receives a UUID `id`, a UUID `idempotencyKey`, an auto-incrementing `seq`, and status `pending`. Offline sales also capture a stock baseline of versions/quantities and decrement local shadow stock; an oversell attempt is rejected before the sale is saved.
3. The queue is processed in `seq` order so dependent operations replay in the correct order; each attempt increments `attempts` and sets `nextAttemptAt` for temporary failures.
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

Temporary failures are network errors, HTTP 429 and HTTP 5xx. They remain `failed` and become eligible again after `1s`, `2s`, `4s`, `8s`, `16s`, capped at `30s`. An operation is bounded at `MAX_SYNC_ATTEMPTS = 5`; once it reaches the limit, `runSync()` marks it `failed` with an explicit message. `queueRetry()` resets `attempts` to `0`, so an explicit retry is bounded but recoverable. Conflicts (HTTP 400, 409 or 422) remain visible and require the user to correct the source record before choosing **Retry after correction**. HTTP 401 marks the operation as failed and requires the user to sign in again.

At startup, `startSyncEngine()` calls `recoverStaleSyncingOperations()`: stale `syncing` operations are reset to `pending` with a recovery message, while operations at or above the retry limit are marked `failed` with an explicit message. Two regression tests cover startup recovery/retry and stopping at the retry limit.

Sync is attempted when:

- the application starts;
- the application becomes active or the window receives focus;
- the browser reports the network is back;
- the user selects **Sync now**.

Browser Background Sync is not required for correctness. Service-worker caching serves the installed app shell; transaction durability is provided by IndexedDB.

## Conflict rules

- Stale product and stock information is detected locally by comparing sale baseline versions with current cached versions, and by server validation, especially insufficient-stock responses.
- A sale whose cached stock changed while offline is marked as a stock conflict before posting; the conflict UI asks the user to refresh stock and record the sale again.
- Local shadow stock never goes below zero and blocks an offline sale that exceeds the shadow quantity.
- Server data is never silently overwritten by a cached product or inventory snapshot.
- The original local transaction and its payload are preserved inside the failed or conflicting operation.
- Corrected retries reuse the original idempotency key, so a retry after a partial success cannot create a duplicate.
- Unsynchronised records are never deleted by cleanup, refresh, restart or a failed sync attempt. `SYNC-02` is closed: stale `syncing` operations are recovered at startup and reset for retry instead of being skipped forever.

## Security and isolation

- The business identifier is resolved on the server from the authenticated membership; a posted business id is validated against that membership.
- An idempotency key already owned by another business returns HTTP 403.
- API requests carry the auth token from local storage and a 401 clears the local session.
- Logout, token expiry and user change clear IndexedDB business data and pending operations; a failed logout API call still clears the local session.
- Service-worker fetch handling never caches `/api/` responses.
- Product, customer and business caches contain only data previously returned to the signed-in user.

## Manual verification — NOT executed

These steps are the remaining external/manual gate; emulated Playwright coverage has passed, but physical-device evidence has not been recorded.

- Open the installed application offline after a previous online load.
- Record a sale, expense and customer while offline; refresh and reopen the browser; confirm records remain in the queue.
- Restore connectivity and confirm server acknowledgement appears only after a successful response.
- Interrupt a request and repeat synchronisation; confirm one server record and one idempotency key.
- Force an insufficient-stock rejection and a changed cached stock version; confirm each conflict is visible and requires explicit correction.
- Check Android Chrome and iPhone Safari that the app opens offline and cached products are viewable, including PWA installation/home-screen launch.
