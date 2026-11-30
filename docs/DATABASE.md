# Database

Phase 3 implements the complete SMARTBIZ PostgreSQL schema with UUID primary keys, decimal money fields, a stock movement ledger, business-scoped constraints, soft deletion for master records and preserved financial history.

## ERD

```mermaid
erDiagram
    USER ||--o{ BUSINESS : owns
    USER ||--o{ BUSINESS_MEMBERSHIP : joins
    BUSINESS ||--o{ BUSINESS_MEMBERSHIP : has
    BUSINESS ||--o| BUSINESS_SETTINGS : has
    BUSINESS ||--o{ SUBSCRIPTION_RECORD : has
    SUBSCRIPTION_PLAN ||--o{ SUBSCRIPTION_RECORD : assigned_to

    BUSINESS ||--o{ PRODUCT_CATEGORY : has
    PRODUCT_CATEGORY ||--o{ PRODUCT_CATEGORY : parent_of
    BUSINESS ||--o{ PRODUCT : has
    PRODUCT_CATEGORY ||--o{ PRODUCT : categorises

    BUSINESS ||--o{ CUSTOMER : has
    BUSINESS ||--o{ SUPPLIER : has

    BUSINESS ||--o{ SALE : has
    CUSTOMER ||--o{ SALE : buys
    SALE ||--o{ SALE_ITEM : contains
    PRODUCT ||--o{ SALE_ITEM : sold_as

    BUSINESS ||--o{ PURCHASE : has
    SUPPLIER ||--o{ PURCHASE : supplies
    PURCHASE ||--o{ PURCHASE_ITEM : contains
    PRODUCT ||--o{ PURCHASE_ITEM : bought_as

    BUSINESS ||--o{ PAYMENT : records
    SALE ||--o{ PAYMENT : receives
    PURCHASE ||--o{ PAYMENT : pays
    CUSTOMER ||--o{ PAYMENT : repays
    SUPPLIER ||--o{ PAYMENT : paid_to

    BUSINESS ||--o{ INVENTORY_ADJUSTMENT : has
    PRODUCT ||--o{ INVENTORY_ADJUSTMENT : adjusts
    BUSINESS ||--o{ INVENTORY_MOVEMENT : has
    PRODUCT ||--o{ INVENTORY_MOVEMENT : moves
    SALE ||--o{ INVENTORY_MOVEMENT : deducts
    PURCHASE ||--o{ INVENTORY_MOVEMENT : receives
    INVENTORY_ADJUSTMENT ||--o{ INVENTORY_MOVEMENT : applies

    BUSINESS ||--o{ EXPENSE_CATEGORY : has
    BUSINESS ||--o{ EXPENSE : has
    EXPENSE_CATEGORY ||--o{ EXPENSE : categorises

    BUSINESS ||--o{ SYNCHRONISATION_OPERATION : queues
    BUSINESS ||--o{ AUDIT_LOG : logs
    USER ||--o{ AUDIT_LOG : performs
```

## Model catalogue

| Model | App | Purpose | Key constraints |
|---|---|---|---|
| `User` | `accounts` | Email-based authentication and verification state. | Unique email, unique verification token, UUID PK, timestamps. |
| `Business` | `businesses` | Tenant/root business record. | Unique slug, owner `PROTECT`, currency and timezone defaults. |
| `BusinessSettings` | `businesses` | Low-stock threshold, tax, receipt and brand color preferences. | One-to-one with `Business`; hex color fields default to navy/gold and are serializer-validated. |
| `BusinessMembership` | `businesses` | User access and role within a business. | Unique `(business, user)`, active membership index. |
| `SubscriptionPlan` | `businesses` | Plan catalogue and limits. | Unique code, decimal prices, JSON features. |
| `SubscriptionRecord` | `businesses` | Business subscription state. | Plan `PROTECT`, status index, business/status index. |
| `ProductCategory` | `products` | Hierarchical categories. | Unique active name per business, self-parent, soft delete. |
| `Product` | `products` | Sellable/stockable item. | Unique active SKU per business, non-negative price/cost/stock checks. |
| `Customer` | `customers` | Customer master record and credit limit. | Unique active phone per business, soft delete. |
| `Supplier` | `suppliers` | Supplier master record and terms. | Unique active phone per business, soft delete. |
| `Sale` | `sales` | Completed sales and credit state. | Unique reference and idempotency key per business, non-negative totals/paid checks. |
| `SaleItem` | `sales` | Immutable sold line and unit cost at sale time. | Positive quantity, non-negative price/cost, product `PROTECT`. |
| `Payment` | `sales` | All money-in/money-out events. | Positive amount, unique idempotency key per business, payment type/direction indexes. |
| `ExpenseCategory` | `expenses` | Operating expense categories. | Unique active name per business, soft delete. |
| `Expense` | `expenses` | Operating expenses. | Positive amount, business/date and business/category indexes. |
| `Purchase` | `purchases` | Supplier purchases and supplier debt state. | Unique reference per business, non-negative total check. |
| `PurchaseItem` | `purchases` | Purchased line and historical unit cost. | Positive quantity, non-negative cost, product `PROTECT`. |
| `InventoryMovement` | `inventory` | Append-only stock ledger. | Unique idempotency key per business, non-negative unit cost, business/product and type indexes. |
| `InventoryAdjustment` | `inventory` | Reasoned stock count, damage or correction record. | business/product and business/status indexes, applied timestamp. |
| `SyncOperation` | `synchronization` | Offline queue foundation. | Globally unique idempotency key, status/queued and business/status indexes. |
| `AuditLog` | `audit` | Security and financial action trail. | Business/user nullable for system actions, action and entity indexes. |

## Relationship rules

- Every business-owned model has a `business` foreign key except the abstract bases and `User`.
- A `Business` owner cannot be deleted while owned businesses exist; `PROTECT` preserves ownership history.
- Memberships are the authorization source; roles are `owner`, `admin`, `manager`, `cashier` and `viewer`.
- `Sale.customer` and `Purchase.supplier` are nullable so anonymous/cash transactions remain valid.
- `SaleItem.product` and `PurchaseItem.product` use `PROTECT` so historical transaction lines survive product deletion attempts.
- `Payment` can attach to a `Sale`, `Purchase`, `Customer`, `Supplier`, or none for owner contributions/withdrawals.
- `InventoryMovement` can attach to a `Sale`, `Purchase`, `InventoryAdjustment`, or none for opening stock.
- `AuditLog.business` and `AuditLog.user` are nullable to preserve system-originated events.
- `SyncOperation` is a Phase 3 queue foundation; the full offline engine remains Phase 5.

## Money and quantity rules

- All monetary fields use `DecimalField(max_digits=14, decimal_places=2)` with `NGN` defaults.
- All quantities use `DecimalField(max_digits=14, decimal_places=3)`.
- Tax rate uses 2 decimal places and low-stock thresholds use 3 decimal places.
- Currency is stored per transaction to support future multi-currency behaviour without hardcoding accounting logic.
- `Sale.balance_amount = max(total_amount - paid_amount, 0.00)`, where `paid_amount` is net of `sale_refund`.
- `Purchase.balance_amount = max(total_amount - amount_paid, 0.00)`.
- Payments are positive-only and typed as `sale_payment`, `customer_credit_repayment`, `supplier_payment`, `owner_contribution`, `owner_withdrawal`, or `sale_refund`.
- Payment direction is enforced by payment type; client direction overrides are rejected when mismatched.
- Owner contributions and withdrawals are payment records, never revenue or operating expenses.

## Inventory ledger

`Product.stock_quantity` is a cached balance derived from movement application, not an independently trusted stock source.

Supported movement types:

- `opening`
- `purchase`
- `sale`
- `return`
- `adjustment`
- `damage`
- `correction`

Rules:

- `apply_movement` locks the product row and rejects negative resulting balances.
- Opening stock sets `cost_price`.
- Purchase movements update weighted-average cost using `(current_balance * current_cost + incoming_quantity * incoming_cost) / new_balance`.
- Sale items preserve `unit_cost` as the product cost at sale time and track `returned_quantity`.
- Sale returns create positive `return` movements at original unit cost and record `sale_refund` payments.
- Sale voids create positive `correction` movements linked to the original sale.
- Purchase voids create negative `correction` movements linked to the original purchase.
- Adjustments require a reason and create linked ledger movements when applied.
- Idempotency keys deduplicate movements for sales, purchases, openings, adjustments, returns and voids.
- `/api/inventory/reconciliation/` compares cached stock to ledger aggregate and reports deltas/valuation.

## Business isolation

- No API accepts an unverified business ID for data access or writes.
- `BusinessScopedViewSetMixin` restricts reads to businesses where the authenticated user has an active membership.
- `BusinessWritableSerializerMixin` resolves the write business from the request context and checks active membership.
- Services re-check product, customer, supplier, sale and purchase ownership before creating dependent records.
- Unique constraints are business-scoped for active SKUs, phones, categories, transaction references and idempotency keys.

## Soft deletion and history preservation

- Categories, products, customers, suppliers, expense categories and expenses use `is_deleted` and `deleted_at`.
- Active uniqueness constraints ignore soft-deleted rows.
- Completed sales, purchases, payments and inventory movements are not hard-deleted by application workflows.
- Voiding a sale preserves the transaction and records the void reason, timestamp and reversing stock movement.

## Sample development data

A local-only management command seeds clearly labelled sample records:

```powershell
. .\scripts\load_env.ps1
Push-Location backend
& '..\.venv\Scripts\python.exe' manage.py seed_sample_data --force
Pop-Location
```

Use `--clear` before `--force` to remove and recreate SMARTBIZ sample records. The command refuses to run without `--force` or when `DEBUG` is disabled. All sample names, emails, slugs, references and notes are labelled as sample data.

## Verification notes

- Migrations are generated under each app's `migrations/` directory and apply cleanly from an empty database.
- `manage.py makemigrations --check --dry-run` reports no pending model changes.
- Automated model/service and API tests cover business isolation, decimal balances, payments, purchases, sales, inventory movements and reports.
