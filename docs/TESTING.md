# Testing

Final consolidated results: `docs/FINAL_TEST_RESULTS.md`.

Current state — per-business brand color settings (`c1757f2`, 2026-11-30): CI run `46380894935` passed `frontend`, `backend`, `production` and `e2e`. Frontend lint/typecheck, `10` test files / `63` tests, coverage, build and `check:bundle` were green; local coverage was `59.89%` statements, `53.9%` branches, `51.82%` functions and `62.55%` lines. Local bundle was `3` files, Raw `651.6 KiB`, Gzip `190.7 KiB` vs `260 KiB` limit. Backend `check`, `check --deploy`, `makemigrations --check --dry-run`, `migrate --noinput` and `132` tests at `91%` coverage passed; E2E passed `124` tests / `8` skipped (3.0m test time, 4m28s job). The 17-route axe matrix passed in CI E2E across Chromium, Android and WebKit.

Prior UI/UX polish (`8ea1ba9`, 2026-11-29): CI run `46316946026` passed all four jobs with `9` test files / `59` tests, `131` backend tests / `91%` coverage and `124` E2E passed / `8` skipped (4m47s). Post-redesign local bundle was `642.0 KiB` Raw / `188.4 KiB` Gzip vs `260 KiB` limit. Targeted local dashboard axe passed after the contrast fixes. A repeated local WebKit registration attempt was throttled by the backend, but that test passed earlier locally and in clean CI.

Phase 8 closure baseline (2026-11-29) — implementation and final local verification: frontend lint/typecheck, `9` test files / `59` tests, build and `check:bundle` (3 files, Raw `625.8 KiB`, Gzip `185.0 KiB` vs `260 KiB` limit) passed; backend `python manage.py check` reported no issues, `python manage.py makemigrations --check --dry-run` reported no changes, and `pytest --cov=apps --cov-report=term-missing` passed `131` tests at `91%` coverage; E2E with `E2E_PYTHON=python` and `DJANGO_DEV_PORT=8001` passed `124` tests / `8` skipped (10.0m). Output: `C:\Users\SOLUTION\.local\share\opencode\tool-output\tool_228862b150016E38yYlKatKjdS`.

Historical P0 closure verification at `73819fa`: frontend `40` Vitest tests, backend `88` pytest tests at `90%` coverage, Playwright `100` passed / `2` skipped, and CI run `46273766733` green across all four jobs. Runs `46266692336`, `46268432060`, `46273766733` and `46275437264` are valid only for their commits.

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

## UI/UX polish verification — 2026-11-29

### Scope

Commit `8ea1ba9` added the ledger-grade design system, shared shell/navigation/auth/onboarding components, dashboard hero, skip links, focus rings, `aria-current` navigation, screen-reader-safe sync status and WCAG contrast fixes. Backend, sync protocol and security controls were unchanged.

### Commands

From `frontend`:

```powershell
npm run lint
npm run typecheck
npm test
npm run build
npm run check:bundle
npm run test:a11y -- --project=chromium --grep "app/dashboard"
npm run test:e2e
```

### Current evidence

- Local `npm run lint` and `npm run typecheck` passed after the final contrast and label fixes.
- Local `npm test` passed `9` test files / `59` tests.
- Targeted local axe run passed for `/app/dashboard`; the full 17-route axe matrix passed across all three projects in CI.
- CI run `46316946026` passed all four jobs; E2E completed in 4m47s with `124` passed / `8` skipped.
- Post-redesign local bundle check observed `642.0 KiB` Raw / `188.4 KiB` Gzip vs `260 KiB` limit; CI `check:bundle` passed.
- A repeated local WebKit registration attempt failed only because the backend throttled registration (`Request was throttled. Expected available in 2401 seconds.`); that test passed earlier locally and in clean CI.

Not executed: manual keyboard/screen-reader/zoom audit, physical-device checks, Lighthouse/production-like profiling, real deployment/restore evidence and billing integration.

## Phase 8 closure verification — 2026-11-29

Final local verification for the Phase 8 closure baseline; current brand color settings results are recorded above and current CI status is run `46380894935` for `c1757f2`.

### Commands

From `frontend`:

```powershell
npm run lint
npm run typecheck
npm test
npm run build
npm run check:bundle
$env:E2E_PYTHON = 'python'
$env:DJANGO_DEV_PORT = '8001'
npm run test:e2e
```

From `backend`:

```powershell
python manage.py check
python manage.py makemigrations --check --dry-run
pytest --cov=apps --cov-report=term-missing
```

### Results

- Frontend lint and typecheck passed.
- Vitest: `9` test files / `59` tests passed, including two `SYNC-02` regression tests for startup recovery/retry and the retry limit.
- Build passed with non-fatal zod Rollup comment warnings and a Vite chunk >500 kB warning.
- `check:bundle` passed: `3` files, Raw `625.8 KiB`, Gzip `185.0 KiB` vs `260 KiB` limit.
- Backend check: no issues; migration check: no changes.
- Backend: `131` passed, `91%` coverage.
- Playwright E2E: `124` passed, `8` skipped (10.0m); output at `C:\Users\SOLUTION\.local\share\opencode\tool-output\tool_228862b150016E38yYlKatKjdS`.
- E2E fixes after the previous failed run: legal pages render a `<main>` landmark, fixing `/terms` and `/privacy` axe timeouts; sale specs select products by option value after the label-format change, fixing sale/credit/offline/sync journey timeouts.
- `git diff --check` was clean apart from LF→CRLF warnings for this docs pass.

Not executed: real VPS deployment/HTTPS/auth/PWA/offline checks, real backup restore drill and RPO/RTO approval, physical-device checks, manual accessibility audit, Lighthouse/production-like profiling and real billing integration. These are accepted risks for repository closure, not verified evidence.

Local sample data can be tested with:

```powershell
. .\scripts\load_env.ps1
Push-Location backend
& '..\.venv\Scripts\python.exe' manage.py seed_sample_data --force
& '..\.venv\Scripts\python.exe' manage.py seed_sample_data --force --clear
& '..\.venv\Scripts\python.exe' manage.py seed_performance_data --force
Pop-Location
```

`seed_performance_data` is local-only (blocked when `IS_PRODUCTION`) and defaults to 2000 products, 500 customers, 1000 sales and 300 expenses. Generating it does not constitute a completed large-dataset profiling run.
