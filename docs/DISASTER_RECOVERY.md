# Disaster Recovery

Verification status: `docs/BACKUP_RECOVERY_VERIFICATION.md`.

This document covers backup, restore and incident recovery for the production Docker Compose stack.

## Backup scope

- PostgreSQL database: `scripts/backup.sh` creates a custom-format compressed dump.
- Media files: the `media-data` Docker volume must be archived separately.
- Static files: rebuilt from application code and do not require separate backup.
- Secrets: stored only on the VPS in `.env.production` and TLS certificate files; never commit them.

## Scheduled database backups

Configure cron on the VPS:

```bash
0 */6 * * * cd /srv/smartbiz && BACKUP_DIR=/srv/smartbiz/backups BACKUP_RETENTION_DAYS=30 bash scripts/backup.sh >> /var/log/smartbiz-backup.log 2>&1
```

Run an on-demand backup:

```bash
BACKUP_DIR=/srv/smartbiz/backups bash scripts/backup.sh
```

Inspect a backup:

```bash
gunzip -c /srv/smartbiz/backups/smartbiz-db-20261129T120000Z.dump.gz | pg_restore --list
```

## Media backup

```bash
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
BACKUP_DIR=/srv/smartbiz/backups
docker run --rm \
  -v smartbiz_media-data:/data \
  -v "$BACKUP_DIR:/backup" \
  alpine:3.20 \
  tar -czf "/backup/smartbiz-media-$STAMP.tgz" -C /data .
```

Confirm the Compose project name before running this command; the volume name prefix may differ if `COMPOSE_PROJECT_NAME` is changed.

## Restore procedure

Restoration is destructive and requires explicit confirmation.

```bash
CONFIRM_RESTORE=yes bash scripts/restore.sh /srv/smartbiz/backups/smartbiz-db-20261129T120000Z.dump.gz
```

The restore script:

1. Requires `CONFIRM_RESTORE=yes`.
2. Starts PostgreSQL and stops application services.
3. Runs `pg_restore --clean --if-exists --no-owner --exit-on-error`.
4. Restarts backend and frontend.
5. Waits for the backend health endpoint.

Restore media files with:

```bash
docker run --rm \
  -v smartbiz_media-data:/data \
  -v /srv/smartbiz/backups:/backup \
  alpine:3.20 \
  sh -c 'tar -xzf /backup/smartbiz-media-20261129T120000Z.tgz -C /data'
```

## Verification after restore

```bash
curl -fsS https://smartbiz.example.com/health/
docker compose --env-file .env.production -f docker-compose.production.yml ps
docker compose --env-file .env.production -f docker-compose.production.yml logs --tail=100 backend
bash scripts/backup.sh
```

Verify business data, recent sales, payments, customer debt, stock balances, audit logs, login, API synchronisation and PWA offline flow before returning the system to users.

## Incident checklist

1. Record detection time, impact and affected release.
2. Stop new deployments and freeze risky writes if data integrity is uncertain.
3. Preserve logs and the current database volume snapshot.
4. Restore the latest known-good backup in place or in staging first.
5. Verify health, authentication, data integrity and synchronisation.
6. Communicate impact and recovery status to stakeholders.
7. Add a root-cause action item and test the fix before redeploying.

## Recovery targets

Set and agree RPO/RTO targets with the business owner before launch. The provided six-hour backup cron implies a maximum data-loss window of about six hours unless additional WAL/archival shipping is configured.

Restore drills must be performed in staging before production launch and repeated regularly. No actual production backup restore has been executed from this workspace.
