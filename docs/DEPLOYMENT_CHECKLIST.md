# Deployment Checklist

Date: 2026-11-29
Original audit commit: `2086ab3`
Updated evidence commit: `8ea1ba9`
Current state: UI/UX polish (2026-11-29) on top of Phase 8 closure; CI run `46316946026` passed all four jobs for `8ea1ba9`.
Status: **NO-GO for production launch until external gates are executed or formally accepted**

This checklist separates repository readiness from target-environment verification. A passing CI build is not a deployment. The current commit-scoped CI run is `46316946026`; historical runs (`46266692336`, `46268432060`, `46273766733`, `46275437264`) are valid only for their commits.

## Repository checks

| Item | Status | Evidence |
|---|---|---|
| Current repository baseline | `8ea1ba9` | UI/UX polish commit pushed to `origin/develop`; Phase 8 closure baseline remains `73819fa` |
| CI green | Current | Run `46316946026`: backend, frontend, production and e2e all passed for `8ea1ba9` |
| Backend checks | Pass (local) | `python manage.py check`: no issues; `python manage.py makemigrations --check --dry-run`: no changes |
| Backend tests/coverage | Pass (local) | `pytest --cov=apps --cov-report=term-missing`: `131` passed, `91%` coverage |
| Frontend tests/build/bundle | Pass (local/CI) | `npm test`: `9` files / `59` tests; lint/typecheck/build passed (non-fatal zod Rollup comments and Vite chunk >500 kB warning); CI `check:bundle` green; post-redesign local observation `3` files, Raw `642.0 KiB`, Gzip `188.4 KiB` vs `260 KiB` limit |
| Accessibility automation | Pass (CI) | axe matrix green on 17 routes across Chromium, Android and WebKit in CI E2E at `8ea1ba9`; manual audit remains external (`UX-03`) |
| E2E | Pass (CI) | `124` passed, `8` skipped (4m47s) in CI run `46316946026`. Local Phase 8 baseline: `124` passed / `8` skipped (10.0m), output `C:\Users\SOLUTION\.local\share\opencode\tool-output\tool_228862b150016E38yYlKatKjdS`; later repeated local WebKit registration was throttled but passed in CI |
| Compose config validation | Historical only | `.github/workflows/ci.yml:147-168`; local `config --quiet` at `73819fa` |
| Production image builds | Historical only | CI production job at runs for earlier commits |
| Shell script syntax/dry runs | Partial | `bash -n` historically; checksum/restore preflight, alert/smoke and backup dry-run steps configured in CI; current CI status is run `46316946026` for `8ea1ba9` |
| Secrets excluded | Pass | `.gitignore:12-17`; only example env files tracked |
| Health endpoint | Pass | `backend/config/urls.py:11-16`; `backend/config/test_health.py` |
| Host-aware backend healthcheck | Pass (historical) | `docker-compose.production.yml`; rendered Host header `smartbiz.example.com` |
| Phase 8 repository fixes | Pass (local) | SEC-02–SEC-13, INV-02, SYNC-02, SYNC-03, SUB-01/SUB-02, LEGAL-01 implemented; billing/provider integration excluded by scope |
| UI/UX polish | Pass (local/CI) | `8ea1ba9` ledger-grade design system, shared shell/navigation/auth/onboarding, dashboard hero, skip links, focus rings and contrast fixes; no backend/sync/security behaviour change |

## Target environment checks

| Item | Status | Required evidence |
|---|---|---|
| VPS provisioned | NOT executed | Server access, OS hardening, firewall rules |
| Domain DNS configured | NOT executed | A/AAAA records pointing to VPS |
| Real `.env.production` created | NOT executed | Secrets on VPS only; never in Git |
| TLS certificates provisioned | NOT executed | `infrastructure/tls/fullchain.pem`, `privkey.pem` or configured paths |
| Ports 80/443 open; DB/backend/Redis closed externally | NOT executed | External port scan and Compose network review |
| SMTP configured | NOT executed | Verification/password-reset email delivery test |
| `scripts/deploy.sh` executed | NOT executed | Deployment log and timestamps |
| Public HTTPS health check | NOT executed | `curl https://<domain>/health/` returns `status: ok`, `database: ok` |
| Production auth/PWA/offline checks | NOT executed | Live sign-in, install, offline sale and reconnect evidence |
| Admin/docs exposure restricted | Implemented; VPS verification pending | SEC-11 flag controls in `backend/config/urls.py:39-49` |
| Monitoring/alerts configured | Harness only; execution pending | OPS-01 scripts and Compose log rotation verified in repo; real alerting not executed |
| Log retention configured | NOT executed | Retention/shipping evidence |
| Backup cron enabled | NOT executed | Scheduler evidence and recent real backup artifact |
| Backup checksum/integrity verified on real archive | NOT executed | `scripts/verify-backup.sh` harness exists only |
| Restore drill passed | NOT executed | `docs/BACKUP_RECOVERY_VERIFICATION.md` |
| RPO/RTO agreed | NOT agreed | Business-owner approval |
| Rollback drill passed | NOT executed | `MASTER_PROMPT.md:1272` |
| PWA install verified | NOT executed | Real Android Chrome/iOS Safari |
| Offline sync verified | NOT executed | Real-device checklist in `docs/SYNC_PROTOCOL.md` |
| Manual keyboard/screen-reader/zoom audit | NOT executed | Accessibility sign-off |
| Lighthouse/production-like profiling | NOT executed | LCP/INP/CLS and large-dataset measurements |
| Legal/privacy pages published | Implemented; publication pending | Pages, consent timestamps and export/anonymise endpoints in repo |
| Billing/payment provider integration | NOT implemented — accepted scope limitation | Real provider verification or formal acceptance |

## Deployment blockers

1. `DEP-01` (Critical, external): no actual production deployment is verified, including DNS/TLS/firewall/secrets and production HTTPS/auth/PWA/offline checks.
2. `DEP-02` (Critical, external): no real backup integrity check or restore drill is verified; RPO/RTO not agreed.
3. `UX-01` / `UX-02` (High, external): PWA install and physical-device checks are outstanding.
4. `OPS-01` (High, harness only): health alert/smoke scripts and log rotation exist in the repo; real alerting, aggregation and retention are not verified.
5. Repository portions of `SUB-01`, `SUB-02` and `LEGAL-01` are closed and locally verified; real billing/payment-provider integration is not implemented and publication on the target environment is pending.
6. Closed in `73819fa`: `SEC-01`, `INV-01`, `FIN-01`, `SYNC-01` and `FIN-02`. Closed in Phase 8 closure with local verification: `SEC-02`–`SEC-13`, `INV-02`, `SYNC-02`, `SYNC-03`, `SUB-01`, `SUB-02`, `LEGAL-01`. Closed at `8ea1ba9`: `UX-05` UI/UX polish. No repository-fixable application blocker remains.

## Deployment command set

Only after blockers are closed:

```bash
cp .env.production.example .env.production
# edit .env.production with real secrets on the VPS only
bash scripts/deploy.sh
curl -fsS https://<domain>/health/
```

Do not run destructive restore commands without `CONFIRM_RESTORE=yes` and a verified backup.

## Final deployment decision

**NO-GO for full production launch.** Application-code Phase 8 gaps (including `SYNC-02`) and the `8ea1ba9` UI/UX polish are closed and locally/CI verified; the deployment itself, its recovery path, real-device evidence, manual accessibility audit, profiling and billing integration are not verified and remain accepted risks unless formally accepted by the business owner.
