#!/usr/bin/env bash
set -euo pipefail
BACKUP_FILE="${1:-}"
if [ -z "$BACKUP_FILE" ]; then
  echo "Usage: CONFIRM_RESTORE=yes bash scripts/restore.sh /path/to/backup.dump.gz" >&2
  exit 1
fi
if [ ! -f "$BACKUP_FILE" ]; then
  echo "Backup file not found: $BACKUP_FILE" >&2
  exit 1
fi
if [ "${CONFIRM_RESTORE:-}" != "yes" ]; then
  echo "Set CONFIRM_RESTORE=yes to confirm restore." >&2
  exit 1
fi
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ENV_FILE="$ROOT/.env.production"
if [ ! -f "$ENV_FILE" ]; then
  echo "Missing $ENV_FILE" >&2
  exit 1
fi
cd "$ROOT"
docker compose --env-file "$ENV_FILE" -f docker-compose.production.yml up -d db
docker compose --env-file "$ENV_FILE" -f docker-compose.production.yml stop backend frontend
gunzip -c "$BACKUP_FILE" | docker compose --env-file "$ENV_FILE" -f docker-compose.production.yml exec -T db sh -c 'pg_restore --clean --if-exists --no-owner --exit-on-error -U "$POSTGRES_USER" -d "$POSTGRES_DB"'
docker compose --env-file "$ENV_FILE" -f docker-compose.production.yml start backend frontend
docker compose --env-file "$ENV_FILE" -f docker-compose.production.yml exec -T backend sh -c 'for i in $(seq 1 30); do curl -fsS -H "X-Forwarded-Proto: https" http://127.0.0.1:8000/health/ && exit 0; sleep 2; done; exit 1'
