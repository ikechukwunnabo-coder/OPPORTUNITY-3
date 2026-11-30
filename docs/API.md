# API

Phase 3 exposes the full SMARTBIZ REST API using Django REST Framework. All endpoints are documented by drf-spectacular and enforce business-scoped access.

## Documentation

| URL | Purpose |
|---|---|
| `GET /api/schema/` | OpenAPI schema download. |
| `GET /api/docs/` | Swagger UI. |
| `GET /api/redoc/` | ReDoc UI. |
| `GET /health/` | Infrastructure health check. |

## Authentication

- Token authentication is required for API integrations: `Authorization: Token <token>`.
- Session authentication is disabled for API requests; browser/admin sessions do not authenticate business endpoints.
- All business endpoints require an authenticated user with an active `BusinessMembership`.
- Business context may be supplied through `business` in the request body/query string or URL kwargs; otherwise the first active membership is used.
- An explicitly supplied business ID that the user cannot access returns `403`.

| Method | Endpoint | Purpose |
|---|---|---|
| `POST` | `/api/auth/register/` | Create user account. |
| `POST` | `/api/auth/login/` | Obtain auth token. |
| `POST` | `/api/auth/logout/` | Delete auth token. |
| `POST` | `/api/auth/password-reset/` | Request password reset token. |
| `POST` | `/api/auth/password-reset-confirm/` | Confirm password reset. |
| `POST` | `/api/auth/verify-email/` | Verify email token. |
| `GET` | `/api/auth/me/` | Current user profile. |

## Business

| Method | Endpoint | Purpose |
|---|---|---|
| `POST` | `/api/businesses/register/` | Create business, settings and owner membership. |
| `GET` | `/api/businesses/me/` | Current businesses and active memberships. |
| `GET`, `PUT`, `PATCH` | `/api/businesses/settings/` | Business settings, including `brand_primary_color` and `brand_accent_color`. |
| `GET` | `/api/businesses/subscription-plans/` | Available plans. |

Brand colors must be six-digit hex values with readable foreground contrast and sufficient distinction between primary and accent. Writes are business-scoped through active membership.

## Products

| Method | Endpoint | Purpose |
|---|---|---|
| `GET`, `POST` | `/api/products/categories/` | List/create categories. |
| `GET`, `PUT`, `PATCH`, `DELETE` | `/api/products/categories/{id}/` | Retrieve/update/soft-delete category. |
| `GET`, `POST` | `/api/products/products/` | List/create products with search/filter/ordering. |
| `GET`, `PUT`, `PATCH`, `DELETE` | `/api/products/products/{id}/` | Retrieve/update/soft-delete product. |

## Inventory

| Method | Endpoint | Purpose |
|---|---|---|
| `POST` | `/api/inventory/opening-stock/` | Record opening stock movement. |
| `GET` | `/api/inventory/balance/` | Current stock balance, optionally per product. |
| `GET` | `/api/inventory/low-stock/` | Products at or below reorder threshold. |
| `GET` | `/api/inventory/reconciliation/` | Compare cached stock vs ledger, return delta/valuation/low-stock flags. |
| `GET`, `POST` | `/api/inventory/movements/` | List/create ledger movements. |
| `GET` | `/api/inventory/movements/{id}/` | Retrieve movement. |
| `GET`, `POST` | `/api/inventory/adjustments/` | List/create reason-coded adjustments. |
| `GET` | `/api/inventory/adjustments/{id}/` | Retrieve adjustment. |

## Sales and payments

| Method | Endpoint | Purpose |
|---|---|---|
| `GET`, `POST` | `/api/sales/sales/` | List/create cash, credit and partially paid sales. |
| `GET` | `/api/sales/sales/{id}/` | Retrieve sale with items and payments. |
| `POST` | `/api/sales/sales/{id}/void/` | Void sale and create reversing stock movement. |
| `POST` | `/api/sales/sales/{id}/returns/` | Full/partial return; restores stock with `return` movement and records refund. |
| `GET` | `/api/sales/sales/{id}/receipt/` | Receipt payload with balance. |
| `GET`, `POST` | `/api/sales/payments/` | List/create sale, repayment, supplier, owner, or refund payment records. |
| `GET` | `/api/sales/payments/{id}/` | Retrieve payment. |

## Customers and suppliers

| Method | Endpoint | Purpose |
|---|---|---|
| `GET`, `POST` | `/api/customers/customers/` | List/create customers. |
| `GET`, `PUT`, `PATCH`, `DELETE` | `/api/customers/customers/{id}/` | Retrieve/update/soft-delete customer. |
| `GET` | `/api/customers/customers/{id}/history/` | Customer transaction history. |
| `GET` | `/api/customers/customers/{id}/balance/` | Outstanding customer debt. |
| `POST` | `/api/customers/customers/{id}/repayments/` | Record customer debt repayment. |
| `GET`, `POST` | `/api/suppliers/suppliers/` | List/create suppliers. |
| `GET`, `PUT`, `PATCH`, `DELETE` | `/api/suppliers/suppliers/{id}/` | Retrieve/update/soft-delete supplier. |
| `GET` | `/api/suppliers/suppliers/{id}/purchase-history/` | Supplier purchase history. |
| `GET` | `/api/suppliers/suppliers/{id}/balance/` | Outstanding supplier debt. |

## Purchases and expenses

| Method | Endpoint | Purpose |
|---|---|---|
| `GET`, `POST` | `/api/purchases/purchases/` | List/create purchases and stock receipts. |
| `GET` | `/api/purchases/purchases/{id}/` | Retrieve purchase with items and payments. |
| `POST` | `/api/purchases/purchases/{id}/supplier-payments/` | Record supplier payment against purchase. |
| `POST` | `/api/purchases/purchases/{id}/void/` | Void purchase and create reversing stock movements. |
| `GET`, `POST` | `/api/expenses/categories/` | List/create expense categories. |
| `GET`, `PUT`, `PATCH`, `DELETE` | `/api/expenses/categories/{id}/` | Retrieve/update/soft-delete category. |
| `GET`, `POST` | `/api/expenses/expenses/` | List/create operating expenses with date filtering. |
| `GET`, `PUT`, `PATCH`, `DELETE` | `/api/expenses/expenses/{id}/` | Retrieve/update/soft-delete expense. |

## Reports

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/reports/sales-summary/` | Sales revenue, payments and debt summary. |
| `GET` | `/api/reports/expense-summary/` | Operating expense summary. |
| `GET` | `/api/reports/inventory-summary/` | Stock quantity and valuation summary. |
| `GET` | `/api/reports/customer-debts/` | Outstanding customer debt report. |
| `GET` | `/api/reports/profit-and-loss/` | Gross profit, operating expenses and operating profit. |
| `GET` | `/api/reports/dashboard/` | Consolidated dashboard metrics and recent transactions. |
| `GET` | `/api/reports/sales-export/` | CSV sales export filtered by `date_from` and `date_to`; returns `text/csv; charset=utf-8` with a `Content-Disposition: attachment; filename="smartbiz-sales-{business.slug}.csv"` header. |

## Sync and audit

| Method | Endpoint | Purpose |
|---|---|---|
| `GET`, `POST` | `/api/sync/operations/` | Record or replay server acknowledgements for offline operations. Repeating an idempotency key returns the existing scoped record with HTTP 200; using a key owned by another business returns HTTP 403. |
| `GET`, `PATCH`, `DELETE` | `/api/sync/operations/{id}/` | Retrieve or update a queued operation. |
| `POST` | `/api/sync/operations/{id}/retry/` | Mark an operation pending and increment attempts. |
| `GET` | `/api/audit/logs/` | List audit logs with filtering. |
| `GET` | `/api/audit/logs/{id}/` | Retrieve audit log. |

The complete offline queue, retry, conflict and acknowledgement protocol is documented in `docs/SYNC_PROTOCOL.md`.

## Conventions

- List endpoints use page-number pagination with `page_size` (default `50`, maximum `200`).
- Filtering, search and ordering are available where declared by each viewset.
- Validation errors use the consistent envelope below:

```json
{
  "error": {
    "code": "validation_error",
    "message": "The submitted data is invalid.",
    "details": {}
  }
}
```

- Codes include `validation_error`, `authentication_required`, `permission_denied`, `not_found`, `method_not_allowed`, `conflict`, `rate_limited` and `request_failed`.
- Throttles are `30/hour` for anonymous requests and `1000/hour` for authenticated users.
- Duplicate submissions should use `idempotency_key` on sales, payments, purchases and inventory operations.

## Local sample data

```powershell
. .\scripts\load_env.ps1
Push-Location backend
& '..\.venv\Scripts\python.exe' manage.py seed_sample_data --force
Pop-Location
```

Sample records are clearly labelled and must never be used for production sales.
