#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ENV_FILE="$ROOT/.env.production"

usage() {
  cat <<'EOF'
Usage: CONFIRM_RESTORE=yes bash scripts/restore.sh BACKUP_FILE [--dry-run]

Restores a verified PostgreSQL backup and restarts dependent services.

Options:
  --dry-run                 Verify the backup and print planned commands only
  --allow-missing-checksum  Restore even when no checksum file exists
  -h, --help                Show this help

Environment:
  CONFIRM_RESTORE=yes       Required for a real restore
  ALLOW_UNVERIFIED_BACKUP=yes  Equivalent to --allow-missing-checksum
EOF
}

DRY_RUN=0
ALLOW_MISSING=0
BACKUP_FILE=""

while [ "$#" -gt 0 ]; do
  case "$1" in
    --dry-run)
      DRY_RUN=1
      shift
      ;;
    --allow-missing-checksum)
      ALLOW_MISSING=1
      shift
      ;;
    -h|--help)
      usage
      exit 0
      ;;
    -*)
      echo "Unknown argument: $1" >&2
      usage >&2
      exit 2
      ;;
    *)
      if [ -n "$BACKUP_FILE" ]; then
        echo "Only one backup file is supported." >&2
        exit 2
      fi
      BACKUP_FILE="$1"
      shift
      ;;
  esac
done

if [ -z "$BACKUP_FILE" ]; then
  echo "A backup file is required." >&2
  usage >&2
  exit 2
fi

if [ ! -f "$ENV_FILE" ] && [ "$DRY_RUN" != "1" ]; then
  echo "Missing $ENV_FILE" >&2
  exit 1
fi

if [ "$DRY_RUN" != "1" ] && [ "${CONFIRM_RESTORE:-}" != "yes" ]; then
  echo "Set CONFIRM_RESTORE=yes to confirm restore." >&2
  exit 1
fi

cd "$ROOT"

VERIFY_ARGS=()
if [ "$ALLOW_MISSING" = "1" ]; then
  VERIFY_ARGS+=(--allow-missing-checksum)
fi

if [ -f "$BACKUP_FILE" ]; then
  bash "$ROOT/scripts/verify-backup.sh" "$BACKUP_FILE" "${VERIFY_ARGS[@]}"
elif [ "$DRY_RUN" = "1" ]; then
  echo "[dry-run] backup file not present; skipping verification"
else
  echo "Backup file not found: $BACKUP_FILE" >&2
  exit 1
fi

COMPOSE=(docker compose --env-file "$ENV_FILE" -f docker-compose.production.yml)

if [ "$DRY_RUN" = "1" ]; then
  echo "[dry-run] would start db only"
  echo "[dry-run] would stop backend and frontend"
  echo "[dry-run] would pg_restore --clean --if-exists --no-owner --exit-on-error from <backup>"
  echo "[dry-run] would start backend and frontend"
  echo "[dry-run] would poll backend /health/ for up to 60 seconds"
  exit 0
fi

"${COMPOSE[@]}" up -d db
"${COMPOSE[@]}" stop backend frontend
gunzip -c "$BACKUP_FILE" | "${COMPOSE[@]}" exec -T db \
  sh -c 'pg_restore --clean --if-exists --no-owner --exit-on-error -U "$POSTGRES_USER" -d "$POSTGRES_DB"'
"${COMPOSE[@]}" start backend frontend
"${COMPOSE[@]}" exec -T backend sh -c 'for i in $(seq 1 30); do curl -fsS -H "X-Forwarded-Proto: https" http://127.0.0.1:8000/health/ && exit 0; sleep 2; done; exit 1'
