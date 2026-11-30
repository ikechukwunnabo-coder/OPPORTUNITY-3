# Deployment Checklist

Date: 2026-11-29
Original audit commit: `2086ab3`
Updated evidence commit: `c1757f2`
Current state: per-business brand color settings (2026-11-30) on top of UI/UX polish and Phase 8 closure; CI run `46380894935` passed all four jobs for `c1757f2`.
Status: **NO-GO for production launch until external gates are executed or formally accepted**

This checklist separates repository readiness from target-environment verification. A passing CI build is not a deployment. The current commit-scoped CI run is `46380894935`; historical runs (`46266692336`, `46268432060`, `46273766733`, `46275437264`, `46316946026`, `46370013835`) are valid only for their commits.

## Repository checks

| Item | Status | Evidence |
|---|---|---|
| Current repository baseline | `c1757f2` | Per-business brand color settings commit pushed to `origin/develop`; UI/UX polish baseline `8ea1ba9` and Phase 8 closure baseline `73819fa` remain historical |
| CI green | Current | Run `46380894935`: backend, frontend, production and e2e all passed for `c1757f2` |
| Backend checks | Pass (local/CI) | `python manage.py check`: no issues; `python manage.py makemigrations --check --dry-run`: no changes; new settings migration applied in CI |
| Backend tests/coverage | Pass (local/CI) | `pytest --cov=apps --cov-report=term-missing`: `132` passed, `91%` coverage |
| Frontend tests/build/bundle | Pass (local/CI) | `npm test`: `10` files / `63` tests; lint/typecheck/coverage/build passed; CI `check:bundle` green; local `3` files, Raw `651.6 KiB`, Gzip `190.7 KiB` vs `260 KiB` limit |
| Accessibility automation | Pass (CI) | axe matrix green on 17 routes across Chromium, Android and WebKit in current CI E2E at `c1757f2`; manual audit remains external (`UX-03`) |
| E2E | Pass (CI) | `124` passed, `8` skipped (3.0m test time, 4m28s job) in CI run `46380894935`. Local Phase 8 baseline: `124` passed / `8` skipped (10.0m), output `C:\Users\SOLUTION\.local\share\opencode\tool-output\tool_228862b150016E38yYlKatKjdS`; later repeated local WebKit registration was throttled but passed in CI |
| Compose config validation | Historical only | `.github/workflows/ci.yml:147-168`; local `config --quiet` at `73819fa`; CI production job passed at `c1757f2` |
| Production image builds | Pass (CI) | Production job in run `46380894935` built both images |
| Shell script syntax/dry runs | Partial | `bash -n` historically; checksum/restore preflight, alert/smoke and backup dry-run steps configured in CI; current CI status is run `46380894935` for `c1757f2` |
| Secrets excluded | Pass | `.gitignore:12-17`; only example env files tracked |
| Health endpoint | Pass | `backend/config/urls.py:11-16`; `backend/config/test_health.py` |
| Host-aware backend healthcheck | Pass (historical) | `docker-compose.production.yml`; rendered Host header `smartbiz.example.com` |
| Phase 8 repository fixes | Pass (local) | SEC-02–SEC-13, INV-02, SYNC-02, SYNC-03, SUB-01/SUB-02, LEGAL-01 implemented; billing/provider integration excluded by scope |
| UI/UX polish | Pass (local/CI) | `8ea1ba9` ledger-grade design system, shared shell/navigation/auth/onboarding, dashboard hero, skip links, focus rings and contrast fixes; no backend/sync/security behaviour change |
| Brand color settings | Pass (local/CI) | `c1757f2` per-business primary/accent colors available to all businesses, validated hex persistence, runtime CSS tokens and settings card; no auth/sync/billing/gate change |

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
6. Closed in `73819fa`: `SEC-01`, `INV-01`, `FIN-01`, `SYNC-01` and `FIN-02`. Closed in Phase 8 closure with local verification: `SEC-02`–`SEC-13`, `INV-02`, `SYNC-02`, `SYNC-03`, `SUB-01`, `SUB-02`, `LEGAL-01`. Closed at `8ea1ba9`: `UX-05` UI/UX polish. Added at `c1757f2`: per-business brand color settings. No repository-fixable application blocker remains.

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

**NO-GO for full production launch.** Application-code Phase 8 gaps (including `SYNC-02`), the `8ea1ba9` UI/UX polish and the `c1757f2` brand color settings are closed and locally/CI verified; the deployment itself, its recovery path, real-device evidence, manual accessibility audit, profiling and billing integration are not verified and remain accepted risks unless formally accepted by the business owner.
