# Deployment Checklist

Date: 2026-11-29
Original audit commit: `2086ab3`
Updated evidence commit: `73819fa`
Status: **NO-GO for production launch**

This checklist separates repository readiness from target-environment verification. A passing CI build is not a deployment.

## Repository checks

| Item | Status | Evidence |
|---|---|---|
| Working tree clean at audited commit | Pass | `73819fa`; `git status -sb` showed `## develop...origin/develop` after push |
| CI green | Pass | Run `46273766733`: backend, frontend, production, e2e all passed after P0 closure |
| Backend tests/coverage | Pass | `88` passed, `90%` coverage |
| Frontend tests/coverage/build | Pass | `40` Vitest tests; coverage thresholds and build passed |
| E2E | Pass | `100` passed, `2` skipped locally and in CI |
| Compose config validation | Pass | `.github/workflows/ci.yml:130-135`; local `config --quiet` |
| Production image builds | Pass | `.github/workflows/ci.yml:136-137`; CI production job |
| Shell script syntax | Pass | `bash -n` for all scripts |
| Secrets excluded | Pass | `.gitignore:12-17`; only example env files tracked |
| Health endpoint | Pass | `backend/config/urls.py:8-13`; `backend/config/test_health.py` |
| Host-aware backend healthcheck | Pass | `docker-compose.production.yml:76`; rendered Host header `smartbiz.example.com` |

## Target environment checks

| Item | Status | Required evidence |
|---|---|---|
| VPS provisioned | Pending | Server access, OS hardening, firewall rules |
| Domain DNS configured | Pending | A/AAAA records pointing to VPS |
| Real `.env.production` created | Pending | Secrets on VPS only; never in Git |
| TLS certificates provisioned | Pending | `infrastructure/tls/fullchain.pem`, `privkey.pem` or configured paths |
| Ports 80/443 open; DB/backend closed | Pending | External port scan and Compose network review |
| SMTP configured | Pending | Password-reset email delivery test |
| `scripts/deploy.sh` executed | Pending | Deployment log and timestamps |
| Public HTTPS health check | Pending | `curl https://<domain>/health/` returns `status: ok`, `database: ok` |
| Admin/docs exposure restricted | Pending | SEC-11 closed or risk accepted |
| Monitoring/alerts configured | Pending | OPS-01 closed |
| Log retention configured | Pending | Retention/shipping evidence |
| Backup cron enabled | Pending | Scheduler evidence and recent backup artifact |
| Restore drill passed | Pending | `docs/BACKUP_RECOVERY_VERIFICATION.md` |
| Rollback drill passed | Pending | `MASTER_PROMPT.md:1272` |
| PWA install verified | Pending | Real Android Chrome/iOS Safari |
| Offline sync verified | Pending | Real-device checklist in `docs/SYNC_PROTOCOL.md:75-82` |
| Legal/privacy pages published | Pending | `LEGAL-01` closed |

## Deployment blockers

1. `DEP-01`: no actual production deployment is verified.
2. `DEP-02`: no backup/restore drill is verified.
3. `SUB-01`: subscription readiness is incomplete.
4. `LEGAL-01`: privacy/terms and data workflows are missing.
5. `UX-01` / `UX-02`: PWA install and real-device checks are outstanding.
6. `OPS-01`: health alerts, log aggregation and retention are not verified.
7. Closed in `73819fa`: `SEC-01`, `INV-01`, `FIN-01`, `SYNC-01` and `FIN-02`.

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

**NO-GO.** Repository artifacts and P0 application fixes are green, but the deployment itself and its recovery path are not verified.
