# Testing

Phase 5 offline-first baseline:

- Frontend: Vitest and React Testing Library — `38` tests passing.
- Backend: pytest and pytest-django — run from workspace root with `powershell -NoProfile -Command ". .\scripts\load_env.ps1; Push-Location backend; & '..\.venv\Scripts\python.exe' -m pytest -q --tb=short; Pop-Location"`.
- Backend checks: `manage.py check` reports no issues.
- Migration check: `manage.py makemigrations --check --dry-run` reports no pending changes.
- CI runs frontend lint, typecheck, tests and build, then backend dependency install, checks and tests.

Backend coverage includes:

- Authentication, registration, email verification, password reset and profile.
- Business registration, settings, plan listing and cross-business denial.
- Product/category CRUD, search, filtering and foreign-category rejection.
- Inventory movements, opening stock, balance, low-stock alerts, adjustments, reconciliation, and cross-business denial.
- Sales: fully paid, credit, partial payments, discounts/tax non-negative validation, voids, receipts, returns (full/partial), payment direction enforcement, overpayment caps.
- Customers/suppliers: CRUD, balances, histories, repayments, supplier payments, cross-business denial; repayment/payment caps at outstanding balance.
- Purchases: creation, weighted-average cost updates, supplier payments, void reversing movements, cross-business denial.
- Expenses: CRUD, categories, date filtering and validation.
- Reports: sales/expense/inventory/debt/P&L summaries, dashboard endpoint, business isolation.
- Sync operation queue, idempotent acknowledgement replay, cross-business idempotency denial and audit log access controls.
- Model tests for UUID keys, timestamps, soft deletion, unique constraints, decimal balances and stock movement rules.
- Offline IndexedDB persistence, server acknowledgement, conflict preservation and exponential-backoff retention.

Phase 4 financial scenarios covered by tests: fully paid sales, credit sales, partially paid sales, customer repayments, discounts, product returns, purchase price changes, inventory adjustments, cancelled/voided transactions, and multiple payments. Phase 5 automated tests cover offline persistence, replay, acknowledgement, conflict retention and retry backoff. The manual Android Chrome and iPhone Safari device checklist is in `docs/SYNC_PROTOCOL.md`; security/end-to-end tests remain for Phase 6.

Local sample data can be tested with:

```powershell
. .\scripts\load_env.ps1
Push-Location backend
& '..\.venv\Scripts\python.exe' manage.py seed_sample_data --force
& '..\.venv\Scripts\python.exe' manage.py seed_sample_data --force --clear
Pop-Location
```
