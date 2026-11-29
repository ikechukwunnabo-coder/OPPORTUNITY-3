# Backup and Recovery Verification

Date: 2026-11-29
Original audit commit: `2086ab3`
Updated evidence commit: `73819fa`
Status: **Not verified**

SMARTBIZ has backup and restore tooling, but no restore drill has been executed from this workspace. The scripts are prepared, not operationally proven.

## Implemented artifacts

| Item | Evidence | Status |
|---|---|---|
| Backup script | `scripts/backup.sh:10-16` creates a timestamped compressed `pg_dump` and applies retention cleanup. | Implemented |
| Restore script | `scripts/restore.sh:12-27` requires `CONFIRM_RESTORE=yes`, stops app services, runs `pg_restore --clean --if-exists --no-owner --exit-on-error`, restarts and waits for health. | Implemented |
| Deploy-time backup | `scripts/deploy.sh:11` runs backup before build/up. | Implemented |
| Backup docs | `docs/DISASTER_RECOVERY.md:1-97` documents backup, restore and incident procedure. | Implemented |
| Shell syntax | `bash -n` passed for all shell scripts. | Verified |
| Secret exclusion | `.gitignore:12-17` excludes backups and real env files. | Verified |

## Verification matrix

| Check | Result | Evidence |
|---|---|---|
| Backup script syntax | Pass | `bash -n scripts/backup.sh` |
| Restore script syntax | Pass | `bash -n scripts/restore.sh` |
| Backup execution against real production DB | Not run | No output/artifact in workspace |
| Backup integrity check | Not run | No checksum/restore test recorded |
| Restore into staging | Not run | `docs/DISASTER_RECOVERY.md:97` states no actual restore executed |
| Rollback drill | Not run | `MASTER_PROMPT.md:1272` remains unverified |
| RPO/RTO agreed | Not agreed | `docs/DISASTER_RECOVERY.md:95` requires business-owner agreement |
| Offsite copy | Not configured/verified | VPS configuration is out of workspace |
| Backup encryption at rest | Not verified | VPS/storage configuration is out of workspace |
| Cron/schedule verification | Not run | Only documented cron expectation in `docs/DISASTER_RECOVERY.md:95` |

## Required restore drill before launch

1. Provision a staging environment with the same Compose configuration.
2. Seed known data and record table counts plus a few financial/inventory totals.
3. Run `scripts/backup.sh` and verify the archive exists and is non-empty.
4. Mutate or delete staging data.
5. Run `scripts/restore.sh` with `CONFIRM_RESTORE=yes` against staging.
6. Verify health, authentication, business counts, sales totals, stock balances and sync operations match the pre-drill snapshot.
7. Verify application rollback after a deliberately failed deployment.
8. Record date, operator, source backup, durations, checksums and results.
9. Agree and publish RPO/RTO targets with the business owner.

## Decision impact

Backup and recovery is a **Critical** open gate. Commercial launch must not proceed until at least one successful staging restore and rollback drill is recorded. See `docs/PRODUCTION_READINESS_REPORT.md`.
