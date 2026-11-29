# Deployment Checklist

Date: 2026-11-29
Commit: `2086ab3`
Status: **NO-GO for production launch**

This checklist separates repository readiness from target-environment verification. A passing CI build is not a deployment.

## Repository checks

| Item | Status | Evidence |
|---|---|---|
| Working tree clean at audited commit | Pass | `2086ab3`; `git status` showed no changes after push |
| CI green | Pass | Run `46266692336`: backend, frontend, production, e2e all passed |
| Backend tests/coverage | Pass | `82` passed, `90%` coverage |
| Frontend tests/coverage/build | Pass | `39` Vitest tests; coverage thresholds and build passed |
| E2E | Pass | `100` passed, `2` skipped locally; CI E2E passed |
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
3. `SEC-01`: writable foreign keys permit cross-business linking.
4. `SUB-01`: subscription readiness is incomplete.
5. `LEGAL-01`: privacy/terms and data workflows are missing.
6. `UX-01` / `UX-02`: PWA install and real-device checks are outstanding.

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

**NO-GO.** Repository artifacts are ready for validation, but the deployment itself and its recovery path are not verified.
