#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ENV_FILE="$ROOT/.env.production"

usage() {
  cat <<'EOF'
Usage: DRY_RUN=1 bash scripts/backup.sh [--dry-run]

Creates a compressed, checksummed PostgreSQL backup.

Options:
  --dry-run   Print the planned target without contacting Docker
  -h, --help  Show this help

Environment:
  BACKUP_DIR              Backup directory (default: ./backups)
  BACKUP_RETENTION_DAYS   Delete matching backups older than this (default: 14)
  DRY_RUN=1               Equivalent to --dry-run
EOF
}

load_env() {
  local file="$1" line key value
  [ -f "$file" ] || return 0
  while IFS= read -r line || [ -n "$line" ]; do
    case "$line" in ''|'#'*) continue ;; esac
    key="${line%%=*}"
    value="${line#*=}"
    key="$(printf '%s' "$key" | tr -d '[:space:]')"
    case "$key" in
      BACKUP_DIR|BACKUP_RETENTION_DAYS)
        value="${value#\"}"
        value="${value%\"}"
        value="${value#\'}"
        value="${value%\'}"
        export "$key=$value"
        ;;
    esac
  done < "$file"
}

DRY_RUN="${DRY_RUN:-0}"
while [ "$#" -gt 0 ]; do
  case "$1" in
    --dry-run)
      DRY_RUN=1
      shift
      ;;
    -h|--help)
      usage
      exit 0
      ;;
    *)
      echo "Unknown argument: $1" >&2
      usage >&2
      exit 2
      ;;
  esac
done

if [ -f "$ENV_FILE" ]; then
  load_env "$ENV_FILE"
elif [ "$DRY_RUN" != "1" ]; then
  echo "Missing $ENV_FILE" >&2
  exit 1
fi

cd "$ROOT"

BACKUP_DIR="${BACKUP_DIR:-$ROOT/backups}"
case "$BACKUP_DIR" in
  /*) ;;
  *) BACKUP_DIR="$ROOT/$BACKUP_DIR" ;;
esac

STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
NAME="smartbiz-db-$STAMP.dump.gz"
TARGET="$BACKUP_DIR/$NAME"
CHECKSUM_FILE="$TARGET.sha256"
MANIFEST_FILE="$TARGET.manifest.json"

mkdir -p "$BACKUP_DIR"

if [ "$DRY_RUN" = "1" ]; then
  echo "[dry-run] would create $TARGET"
  echo "[dry-run] would write $CHECKSUM_FILE and $MANIFEST_FILE"
  echo "[dry-run] would prune backups older than ${BACKUP_RETENTION_DAYS:-14} days"
  exit 0
fi

TMP_TARGET="$TARGET.tmp"
cleanup() {
  rm -f "$TMP_TARGET"
}
trap cleanup EXIT

docker compose --env-file "$ENV_FILE" -f docker-compose.production.yml exec -T db \
  sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc' | gzip > "$TMP_TARGET"

gzip -t "$TMP_TARGET"
mv "$TMP_TARGET" "$TARGET"
trap - EXIT

(cd "$BACKUP_DIR" && sha256sum "$NAME" > "$NAME.sha256")
CHECKSUM="$(awk '{print $1}' "$CHECKSUM_FILE")"
BYTES="$(wc -c < "$TARGET" | tr -d '[:space:]')"
printf '{\n  "backup": "%s",\n  "created_at": "%s",\n  "bytes": %s,\n  "sha256": "%s"\n}\n' \
  "$NAME" "$STAMP" "$BYTES" "$CHECKSUM" > "$MANIFEST_FILE"

find "$BACKUP_DIR" -maxdepth 1 -type f -name 'smartbiz-db-*.dump.gz*' \
  -mtime +"${BACKUP_RETENTION_DAYS:-14}" -delete

echo "$TARGET"
