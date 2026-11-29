# Production Readiness Report

Audit date: 2026-11-29
Audited commit: `2086ab3` (`develop`, pushed to `origin/develop`)
CI evidence: GitHub Actions run `46266692336` completed successfully (`backend`, `frontend`, `production`, `e2e`).

## Final decision

**3. Not ready for release.**

SMARTBIZ has strong automated regression coverage and a validated production configuration, but multiple Critical and High gates remain open. The application must not be marketed as production-ready, must not accept unrestricted customer data, and must not be used for commercial billing until the blockers below are closed or explicitly accepted in writing by the business owner.

This is not a claim that the application is insecure by design; it is a statement that required launch evidence and several controls are absent or unverified.

## Severity definitions

- **Critical**: launch blocker; no safe workaround is evidenced.
- **High**: major defect or unverified gate; blocks commercial release and normally blocks a pilot with real customer data.
- **Medium**: significant gap; must be scheduled before general availability.
- **Low**: hardening or polish item; track and fix in normal maintenance.

## Verified evidence

| Area | Evidence | Status |
|---|---|---|
| CI | Run `46266692336`: `backend`, `frontend`, `production` and `e2e` jobs all passed. | Verified |
| Backend tests | `python -m pytest --cov=apps`: `82` passed, `90%` coverage. | Verified |
| Frontend tests | Vitest `5` files, `39` tests passing; coverage `56.32%` statements, `49.95%` branches, `49.22%` functions, `58.96%` lines. | Verified |
| E2E | Local Playwright run: `100` passed, `2` skipped; CI E2E job also passed. | Verified |
| Production config | `docker compose --env-file .env.production.example -f docker-compose.production.yml config --quiet` passed; both production images built in CI. | Verified |
| Health check | `/health/` verifies database connectivity and is tested in `backend/config/test_health.py`. | Verified |
| Security scans | CI steps for `npm audit`, `pip-audit` and `bandit` passed in run `46266692336`. | Verified |
| Logging | JSON console logging configured in `backend/config/settings.py:201-243` and `backend/config/log_formatters.py:6-16`. | Verified |
| TLS topology | Nginx TLS/security headers at `infrastructure/nginx/production.conf.template:12-27`; DB/backend have no published ports in `docker-compose.production.yml`. | Verified configuration only |

## Gate assessment

| Gate | Status | Evidence / reason |
|---|---|---|
| Functional completeness | High risk | Core journeys exist, but the exact Prompt 12 scenario is not an automated test; expenses are missing from recent activity/audit history. |
| Database integrity | Medium risk | Ledger services exist, but direct product `stock_quantity`/`cost_price` creation bypasses `InventoryMovement`. |
| Financial accuracy | High risk | Expected figures are code-derived, not executed as one journey; payment overpayment race is unguarded. |
| Inventory accuracy | High risk | Starting-stock ledger bypass; offline stock is not decremented locally. |
| Offline reliability | High risk | Queue/ACK/conflict tests exist, but offline sale ACK cannot create server `SyncOperation` records and stale `syncing` items are never recovered. |
| Synchronisation reliability | High risk | Duplicate prevention is tested, but exact reconnect-with-offline-sale journey is untested. |
| Authentication | Medium risk | Token expiry/reset/revocation are implemented; email verification is inoperative and password policy is not enforced by API. |
| Authorisation | High risk | Sale/payment serializers allow writable foreign keys with no update guard. |
| Business isolation | High risk | Same writable-FK issue can link a business's records to foreign customers/sales. |
| Application security | High risk | CSP absent, token in `localStorage`, throttle cache is per-process, residual reset-token risk. |
| Mobile responsiveness | Medium risk | Responsive components and Pixel 7/iPhone 13 emulation exist; real devices are untested. |
| PWA installation | High risk | Manifest/service worker wired and SW control tested, but installability/install prompt/home-screen launch are untested. |
| Accessibility | Medium risk | Axe passes on 15 routes × 3 emulated projects; manual keyboard/screen-reader/zoom audit and auth/onboarding routes are not covered. |
| Performance | Medium risk | Local dashboard budget check passes; no Lighthouse, throttling, LCP/INP/CLS, large-dataset or production profiling. |
| Backup and recovery | Critical | Scripts exist, but no backup integrity or restore drill has been executed. |
| Deployment configuration | Critical | Compose/CI validation passed, but actual VPS deployment, real secrets, TLS, firewall and HTTPS verification are unexecuted. |
| Monitoring and logging | High risk | Health plus JSON logs exist; no alerting, aggregation or retention service is configured or verified. |
| Documentation | Medium risk | This audit package closes the missing-deliverable gap; `README.md` and `docs/API.md` contained stale/conflicting statements and are corrected. |
| Subscription readiness | High risk | Models and plan listing exist; no data migration seeds plans, no entitlement/expiry enforcement, no billing or frontend plan UI. |
| Legal and privacy readiness | High risk | No published privacy policy, terms, consent capture, deletion/export workflow or retention/legal-basis documentation. |

## Prompt 12 business scenario

Expected figures are consistent with the implementation, but they were **not** executed as one end-to-end automated journey. Analogous tests use different quantities and amounts.

| Expected result | Classification | Evidence |
|---|---|---|
| Quantity sold: 5 | Code-derived; analogous tests only | `backend/apps/sales/services.py:212-223`; `backend/apps/sales/test_api.py:59-77` |
| Revenue ₦60,000 | Code-derived; analogous tests only | `backend/apps/sales/services.py:219-254`; `frontend/e2e/sales.spec.ts:5-28` |
| Payment ₦40,000 / bank transfer | Code-derived; analogous tests only | `backend/apps/sales/services.py:102-108`, `:285-315`; `frontend/e2e/payment-methods.spec.ts:5-40` |
| Customer debt ₦20,000 | Code-derived; analogous tests only | `backend/apps/customers/services.py:9-28`; `backend/apps/reports/test_api.py:184-192` |
| COGS ₦40,000 | Code-derived; analogous tests only | `backend/apps/sales/services.py:259-268`; `backend/apps/reports/services.py:198-202` |
| Gross profit ₦20,000 | Code-derived; analogous tests only | `backend/apps/reports/services.py:203-205`; `backend/apps/reports/test_api.py:195-209` |
| Remaining stock: 15 | Code-derived; analogous tests only | `backend/apps/inventory/services.py:98-129`; `backend/apps/inventory/test_api.py:49-78` |
| Operating expense ₦5,000 | Code-derived; analogous tests only | `backend/apps/reports/services.py:68-80`; `frontend/e2e/expenses.spec.ts:5-23` |
| Operating profit ₦15,000 | Code-derived; analogous tests only | `backend/apps/reports/services.py:217-226`; `backend/apps/reports/test_api.py:195-209` |
| Synchronisation | Component/E2E tests exist; exact sequence untested | `frontend/src/offline/syncEngine.test.ts:21-90`; `frontend/e2e/reconnection.spec.ts:13-35` |
| Duplicate prevention | Verified for component scenarios; exact scenario untested | `frontend/e2e/duplicate-sync.spec.ts:14-39`; `backend/apps/synchronization/test_api.py:81-88` |
| Transaction history | Partial only; expenses omitted | `backend/apps/reports/services.py:138-164`; `backend/apps/expenses/views.py:32-36` |

Result: the arithmetic model supports ₦60,000 revenue, ₦40,000 payment, ₦20,000 debt, ₦40,000 COGS, ₦20,000 gross profit, 15 remaining units, ₦5,000 expense and ₦15,000 operating profit, but this is a code-derived conclusion, not an executed full-scenario test result.

## Critical and High blockers

1. **DEP-01 / DEP-02**: actual production deployment and restore drill are unverified; see `docs/BACKUP_RECOVERY_VERIFICATION.md` and `docs/DEPLOYMENT_CHECKLIST.md`.
2. **FIN-01 / FIN-02 / INV-01 / SYNC-01**: financial/inventory/offline defects and untested exact journey; see `docs/OUTSTANDING_DEFECTS.md`.
3. **SEC-01**: writable foreign keys on sale/payment updates permit cross-business linking; see `docs/FINAL_SECURITY_AUDIT.md`.
4. **UX-01 / LEGAL-01 / SUB-01**: PWA install, legal/privacy and subscription gates are not ready; see `docs/OUTSTANDING_DEFECTS.md`.

## Supporting documents

- `docs/FINAL_SECURITY_AUDIT.md`
- `docs/FINAL_TEST_RESULTS.md`
- `docs/OUTSTANDING_DEFECTS.md`
- `docs/PERFORMANCE_REPORT.md`
- `docs/BACKUP_RECOVERY_VERIFICATION.md`
- `docs/DEPLOYMENT_CHECKLIST.md`
- `docs/LAUNCH_CHECKLIST.md`
- `docs/POST_LAUNCH_IMPROVEMENTS.md`

## Reconsideration criteria

The decision may be revisited only after:

- a production-like restore drill passes and RPO/RTO are agreed;
- a real deployment passes HTTPS, auth, health, PWA, offline sync and backup checks;
- SEC-01 and the High financial/inventory defects are fixed and retested;
- the exact Prompt 12 scenario is automated and green;
- real-device PWA/offline checks and a manual accessibility pass are completed;
- privacy policy, terms, consent and data deletion/export workflows are published;
- subscription plans, entitlement enforcement and billing are verified, or the product is explicitly positioned as free/pilot-only.
