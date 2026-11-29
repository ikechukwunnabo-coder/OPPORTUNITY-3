# Backup and Recovery Verification

Date: 2026-11-29
Original audit commit: `2086ab3`
Updated evidence commit: `73819fa`
Current state: Phase 8 closure (2026-11-29) — implementation and final local verification; CI status is tracked by GitHub Actions for the closure commit.
Status: **Not verified for real backup/restore**

SMARTBIZ has backup and restore tooling, but no real backup integrity check or restore drill has been executed from this workspace. The scripts are prepared and locally dry-run, not operationally proven. CI status is tracked by GitHub Actions for the closure commit; historical evidence remains scoped to its commits.

## Implemented artifacts

| Item | Evidence | Status |
|---|---|---|
| Backup script | `scripts/backup.sh` creates a timestamped, compressed `pg_dump`, writes a SHA-256 checksum plus manifest and applies retention cleanup; supports `DRY_RUN=1`. | Implemented |
| Integrity verification | `scripts/verify-backup.sh` checks gzip integrity, matching SHA-256 checksum and manifest, with `--dry-run`. | Implemented; dry run only |
| Restore script | `scripts/restore.sh` requires `CONFIRM_RESTORE=yes`, verifies the backup first, supports `--dry-run` preflight, stops app services, runs `pg_restore --clean --if-exists --no-owner --exit-on-error`, restarts and waits for health. | Implemented |
| Deploy-time backup | `scripts/deploy.sh:11` runs backup before build/up. | Implemented |
| Backup docs | `docs/DISASTER_RECOVERY.md:1-97` documents backup, restore and incident procedure. | Implemented |
| Shell syntax | `bash -n` passed for all shell scripts historically; CI script dry runs are configured and CI status is tracked by GitHub Actions for the closure commit. | Verified historically |
| Secret exclusion | `.gitignore:12-17` excludes backups and real env files. | Verified |

## Verification matrix

| Check | Result | Evidence |
|---|---|---|
| Backup script syntax | Pass (historical) | `bash -n scripts/backup.sh` |
| Restore script syntax | Pass (historical) | `bash -n scripts/restore.sh` |
| Checksum/manifest verification harness | Implemented, dry run only | `scripts/verify-backup.sh` |
| Backup script dry run | Implemented; CI step configured, not run here | `.github/workflows/ci.yml:162`, `DRY_RUN=1 bash scripts/backup.sh` |
| Restore preflight/dry run | Implemented, no real archive verified | `scripts/restore.sh --dry-run` |
| Backup execution against real production DB | Not run | No output/artifact in workspace |
| Backup integrity check on a real archive | Not run | No checksum/restore test recorded |
| Restore into staging | Not run | `docs/DISASTER_RECOVERY.md:97` states no actual restore executed |
| Rollback drill | Not run | `MASTER_PROMPT.md:1272` remains unverified |
| RPO/RTO agreed | Not agreed | `docs/DISASTER_RECOVERY.md:95` requires business-owner agreement |
| Offsite copy | Not configured/verified | VPS configuration is out of workspace |
| Backup encryption at rest | Not verified | VPS/storage configuration is out of workspace |
| Cron/schedule verification | Not run | Only documented cron expectation in `docs/DISASTER_RECOVERY.md:95` |

## Required restore drill before launch

1. Provision a staging environment with the same Compose configuration.
2. Seed known data and record table counts plus a few financial/inventory totals.
3. Run `scripts/backup.sh` and verify the archive exists, is non-empty and has a matching checksum/manifest via `scripts/verify-backup.sh`.
4. Mutate or delete staging data.
5. Run `scripts/restore.sh --dry-run`, then `scripts/restore.sh` with `CONFIRM_RESTORE=yes` against staging.
6. Verify health, authentication, business counts, sales totals, stock balances and sync operations match the pre-drill snapshot.
7. Verify application rollback after a deliberately failed deployment.
8. Record date, operator, source backup, durations, checksums and results.
9. Agree and publish RPO/RTO targets with the business owner.

## Decision impact

Backup and recovery remains a **Critical external** open gate. Harnesses are implemented, but no real integrity check, restore drill or RPO/RTO approval has been executed. These are accepted risks for repository closure, not verified evidence; commercial launch must not proceed until at least one successful staging restore and rollback drill is recorded or the gate is formally accepted. See `docs/PRODUCTION_READINESS_REPORT.md`.
