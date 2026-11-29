# Production Readiness Report

Audit date: 2026-11-29
Original audited commit: `2086ab3`
Updated evidence commit: `73819fa` (`develop`, pushed to `origin/develop`)
Original CI evidence: GitHub Actions run `46266692336` completed successfully.
P0 closure CI evidence: GitHub Actions run `46273766733` completed successfully (`backend`, `frontend`, `production`, `e2e`).

## Final decision

**3. Not ready for release.**

SMARTBIZ has strong automated regression coverage, a validated production configuration, and the approved P0 application fixes are closed and retested in `73819fa`. Critical deployment/restore gates and several High non-application gates remain open. The application must not be marketed as production-ready, must not accept unrestricted customer data, and must not be used for commercial billing until the remaining blockers below are closed or explicitly accepted in writing by the business owner.

This is not a claim that the application is insecure by design; it is a statement that required launch evidence and several controls are absent or unverified.

## Severity definitions

- **Critical**: launch blocker; no safe workaround is evidenced.
- **High**: major defect or unverified gate; blocks commercial release and normally blocks a pilot with real customer data.
- **Medium**: significant gap; must be scheduled before general availability.
- **Low**: hardening or polish item; track and fix in normal maintenance.

## Verified evidence

| Area | Evidence | Status |
|---|---|---|
| CI | Run `46273766733`: `backend`, `frontend`, `production` and `e2e` jobs all passed after P0 closure; original audit run `46266692336` also passed. | Verified |
| Backend tests | `python -m pytest --cov=apps`: `88` passed, `90%` coverage; includes P0 regression tests and Prompt 12 journey. | Verified |
| Frontend tests | Vitest `5` files, `40` tests passing; coverage `56.7%` statements, `52.13%` branches, `49.3%` functions, `59.33%` lines. | Verified |
| E2E | Local and CI Playwright runs: `100` passed, `2` skipped. | Verified |
| Production config | `docker compose --env-file .env.production.example -f docker-compose.production.yml config --quiet` passed; both production images built in CI run `46273766733`. | Verified |
| Health check | `/health/` verifies database connectivity and is tested in `backend/config/test_health.py`. | Verified |
| Security scans | CI steps for `npm audit`, `pip-audit` and `bandit` passed in runs `46266692336` and `46273766733`. | Verified |
| Logging | JSON console logging configured in `backend/config/settings.py:201-243` and `backend/config/log_formatters.py:6-16`. | Verified |
| TLS topology | Nginx TLS/security headers at `infrastructure/nginx/production.conf.template:12-27`; DB/backend have no published ports in `docker-compose.production.yml`. | Verified configuration only |

## Gate assessment

| Gate | Status | Evidence / reason |
|---|---|---|
| Functional completeness | Medium risk | Core journeys pass E2E and the exact Prompt 12 scenario is automated in `backend/apps/reports/test_prompt12_scenario.py`; expenses are still missing from recent activity/audit history (`SYNC-03`). |
| Database integrity | Low risk | Product opening stock now creates `InventoryMovement` records through `apply_movement()` in `backend/apps/products/serializers.py`. |
| Financial accuracy | Medium risk | Prompt 12 figures are executed in one automated journey; sale payment validation locks the sale row and a DB constraint prevents `paid_amount > total_amount`. |
| Inventory accuracy | Medium risk | Starting-stock ledger bypass is closed; offline stock is still not decremented locally (`INV-02`). |
| Offline reliability | Medium risk | Canonical UUID ACKs and rejected-ACK handling are fixed and tested; stale `syncing` operations still lack startup recovery (`SYNC-02`). |
| Synchronisation reliability | Medium risk | ACK records and idempotency are covered by unit/E2E tests; exact reconnect-with-offline-sale real-device evidence remains outstanding. |
| Authentication | Medium risk | Token expiry/reset/revocation are implemented; email verification is inoperative and password policy is not enforced by API. |
| Authorisation | Medium risk | SEC-01 writable-FK gap is closed and retested; role enforcement remains open (`SEC-02`). |
| Business isolation | Medium risk | Sale/payment FK reassignment is blocked server-side; remaining authorisation gaps are tracked as Medium findings. |
| Application security | High risk | CSP absent, token in `localStorage`, throttle cache is per-process, residual reset-token risk. |
| Mobile responsiveness | Medium risk | Responsive components and Pixel 7/iPhone 13 emulation exist; real devices are untested. |
| PWA installation | High risk | Manifest/service worker wired and SW control tested, but installability/install prompt/home-screen launch are untested. |
| Accessibility | Medium risk | Axe passes on 15 routes × 3 emulated projects; manual keyboard/screen-reader/zoom audit and auth/onboarding routes are not covered. |
| Performance | Medium risk | Local dashboard budget check passes; no Lighthouse, throttling, LCP/INP/CLS, large-dataset or production profiling. |
| Backup and recovery | Critical | Scripts exist, but no backup integrity or restore drill has been executed. |
| Deployment configuration | Critical | Compose/CI validation passed, but actual VPS deployment, real secrets, TLS, firewall and HTTPS verification are unexecuted. |
| Monitoring and logging | High risk | Health plus JSON logs exist; no alerting, aggregation or retention service is configured or verified. |
| Documentation | Medium risk | The audit package closed the missing-deliverable gap; this update records P0 closure evidence. |
| Subscription readiness | High risk | Models and plan listing exist; no data migration seeds plans, no entitlement/expiry enforcement, no billing or frontend plan UI. |
| Legal and privacy readiness | High risk | No published privacy policy, terms, consent capture, deletion/export workflow or retention/legal-basis documentation. |

## Prompt 12 business scenario

The exact scenario is automated in `backend/apps/reports/test_prompt12_scenario.py` and green in CI run `46273766733`. The test creates opening stock of 20 units at ₦8,000, sells 5 units at ₦12,000, records a ₦40,000 bank payment and ₦20,000 customer debt, adds a ₦5,000 transport expense, and verifies duplicate prevention, sync idempotency and audit history.

| Expected result | Status | Evidence |
|---|---|---|
| Quantity sold: 5 and remaining stock: 15 | Automated and passed | `backend/apps/reports/test_prompt12_scenario.py` |
| Revenue ₦60,000, COGS ₦40,000 and gross profit ₦20,000 | Automated and passed | `backend/apps/reports/test_prompt12_scenario.py` |
| Bank payment ₦40,000 and customer debt ₦20,000 | Automated and passed | `backend/apps/reports/test_prompt12_scenario.py` |
| Operating expense ₦5,000 and operating profit ₦15,000 | Automated and passed | `backend/apps/reports/test_prompt12_scenario.py` |
| Duplicate sale prevention and sync idempotency | Automated and passed | `backend/apps/reports/test_prompt12_scenario.py` |
| Audit history contains sale/payment events | Automated and passed | `backend/apps/reports/test_prompt12_scenario.py` |

Result: the full Prompt 12 journey is now an executed automated backend test result. Expenses are still omitted from the dashboard recent-activity feed (`SYNC-03`), but that does not change the asserted financial figures.

## Critical and High blockers

1. **DEP-01 / DEP-02**: actual production deployment and restore drill are unverified; see `docs/BACKUP_RECOVERY_VERIFICATION.md` and `docs/DEPLOYMENT_CHECKLIST.md`.
2. **UX-01 / UX-02**: PWA install and real-device offline behaviour remain unverified.
3. **OPS-01**: health alerts, log aggregation and retention are not configured or verified.
4. **SUB-01 / LEGAL-01**: subscription enforcement and legal/privacy workflows remain incomplete.
5. **Closed P0 application blockers**: `SEC-01`, `INV-01`, `FIN-01`, `SYNC-01` and `FIN-02` were fixed and retested in `73819fa`; see `docs/OUTSTANDING_DEFECTS.md` and `docs/FINAL_TEST_RESULTS.md`.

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

P0 application closure is complete: `SEC-01`, `INV-01`, `FIN-01`, `SYNC-01` and `FIN-02` are fixed and green in `73819fa`. The decision may be revisited only after:

- a production-like restore drill passes and RPO/RTO are agreed;
- a real deployment passes HTTPS, auth, health, PWA, offline sync and backup checks;
- real-device PWA/offline checks and a manual accessibility pass are completed;
- privacy policy, terms, consent and data deletion/export workflows are published;
- subscription plans, entitlement enforcement and billing are verified, or the product is explicitly positioned as free/pilot-only;
- remaining High operational/monitoring gaps are closed or formally accepted.
