# Testing

Final Phase 8 consolidated results: `docs/FINAL_TEST_RESULTS.md`.

P0 closure verification at `73819fa`: frontend `40` Vitest tests, backend `88` pytest tests at `90%` coverage, Playwright `100` passed / `2` skipped, and CI run `46273766733` green across all four jobs.

Phase 5 offline-first baseline:

- Frontend: Vitest and React Testing Library — `38` baseline tests.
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
- Reports: sales/expense/inventory/debt/P&L summaries, dashboard endpoint, date-filtered CSV sales export and business isolation.
- Sync operation queue, idempotent acknowledgement replay, cross-business idempotency denial and audit log access controls.
- Model tests for UUID keys, timestamps, soft deletion, unique constraints, decimal balances and stock movement rules.
- Offline IndexedDB persistence, server acknowledgement, conflict preservation and retry backoff.

Phase 4 financial scenarios covered by tests: fully paid sales, credit sales, partially paid sales, customer repayments, discounts, product returns, purchase price changes, inventory adjustments, cancelled/voided transactions, and multiple payments. Phase 5 automated tests cover offline persistence, replay, acknowledgement, conflict retention and retry backoff. Phase 6 automated security and end-to-end coverage is recorded below.

## Phase 6 verification — 2026-11-28

### Commands

From `frontend`:

```powershell
npm run lint
npm run typecheck
npm test
npm run test:coverage
npm run build
npx playwright test --reporter=dot
```

From workspace root:

```powershell
. .\scripts\load_env.ps1
$env:DJANGO_SECRET_KEY = 'local-verification-only-not-a-production-secret'
Push-Location backend
& '..\.venv\Scripts\python.exe' manage.py check
& '..\.venv\Scripts\python.exe' manage.py makemigrations --check --dry-run
& '..\.venv\Scripts\python.exe' -m pytest --cov=apps
Pop-Location
```

### Results

- Frontend lint: passing with `--max-warnings 0`.
- Frontend typecheck: passing.
- Frontend Vitest: `5` files, `39` tests passing.
- Frontend coverage: `56.32%` statements, `49.95%` branches, `49.22%` functions, `58.96%` lines.
- Frontend build: passing; Vite emits a non-blocking chunk-size warning and Rollup annotation warnings from `zod`.
- CI-only Vitest unhandled `window is not defined` rejections were resolved with teardown-safe offline sync guards.
- `pip-audit` flagged `pytest 8.4.2` (`PYSEC-2026-1845`); `backend/requirements.txt` now pins `pytest 9.0.3`.
- Backend check: `System check identified no issues (0 silenced).`
- Backend migration check: `No changes detected`.
- Backend pytest: `82` passed.
- Backend coverage: `90%` total.
- Playwright E2E: `100` passed, `2` skipped.
  - Projects: `chromium`, `android` (Pixel 7), `webkit` (iPhone 13).
  - Skips are the onboarding journey on non-Chromium projects.
  - Global timeout is `60000` ms to accommodate WebKit context startup.
  - Coverage includes all 18 required journeys, 15 axe WCAG audit routes per project and the performance budget check.

### Known limitations

- The manual Android Chrome and iPhone Safari device checklist in `docs/SYNC_PROTOCOL.md` has not been executed; automated mobile emulation passed.
- Local Docker Desktop was unavailable, so container smoke tests were not run locally.
- `bandit`, `pip-audit` and `safety` were not installed locally; CI is responsible for those scans.
- Residual security risks and audit scope are documented in `docs/SECURITY.md`.

## Phase 7 verification — 2026-11-29

### Commands

From workspace root:

```powershell
docker compose --env-file .env.production.example -f docker-compose.production.yml config --quiet
```

From `frontend`:

```powershell
npm run lint
npm run typecheck
npm test
npm run test:coverage
npm run build
npx playwright test --reporter=dot
```

From `backend`:

```powershell
. ..\scripts\load_env.ps1
python -m pip install -r requirements.txt
python manage.py check
python manage.py makemigrations --check --dry-run
python -m pytest --cov=apps
```

### Results

- Production Compose configuration validates with the example environment file.
- Frontend lint, typecheck, `39` Vitest tests, coverage and build pass; coverage remains `56.32%` statements, `49.95%` branches, `49.22%` functions, `58.96%` lines.
- Backend `check` passes, migrations report `No changes detected`, `82` tests pass, and coverage remains `90%`.
- `/health/` now verifies database connectivity and is covered by `config/test_health.py`.
- Playwright E2E passes `100` tests with `2` skips after increasing expect timeout to `30000` ms and waiting for the CSV toast concurrently with the download event.
- Final E2E output: `C:\Users\SOLUTION\.local\share\opencode\tool-output\tool_225a0a988001S3hiF3dGMmFidA`.
- CI adds a `production` job that validates `docker-compose.production.yml` and builds both production images.
- No production deployment is claimed; HTTPS, auth, database connectivity, health, PWA install, offline sync and backup checks must be repeated on the actual VPS.

Local sample data can be tested with:

```powershell
. .\scripts\load_env.ps1
Push-Location backend
& '..\.venv\Scripts\python.exe' manage.py seed_sample_data --force
& '..\.venv\Scripts\python.exe' manage.py seed_sample_data --force --clear
Pop-Location
```
