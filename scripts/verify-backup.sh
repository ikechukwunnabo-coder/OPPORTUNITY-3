#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

usage() {
  cat <<'EOF'
Usage: bash scripts/verify-backup.sh BACKUP_FILE [--allow-missing-checksum] [--dry-run]

Verifies gzip integrity and the matching SHA-256 checksum and manifest.

Options:
  --allow-missing-checksum  Warn instead of failing when no checksum exists
  --dry-run                 Print planned checks without touching the backup
  -h, --help                Show this help

Environment:
  BACKUP_DIR              Directory searched for a checksum beside the backup
  ALLOW_UNVERIFIED_BACKUP=yes  Equivalent to --allow-missing-checksum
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
      BACKUP_DIR|ALLOW_UNVERIFIED_BACKUP)
        value="${value#\"}"
        value="${value%\"}"
        value="${value#\'}"
        value="${value%\'}"
        export "$key=$value"
        ;;
    esac
  done < "$file"
}

ALLOW_MISSING=0
DRY_RUN=0
BACKUP_FILE=""

while [ "$#" -gt 0 ]; do
  case "$1" in
    --allow-missing-checksum)
      ALLOW_MISSING=1
      shift
      ;;
    --dry-run)
      DRY_RUN=1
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

load_env "$ROOT/.env.production"

if [ -z "$BACKUP_FILE" ]; then
  echo "A backup file is required." >&2
  usage >&2
  exit 2
fi

if [ "${ALLOW_UNVERIFIED_BACKUP:-}" = "yes" ]; then
  ALLOW_MISSING=1
fi

if [ "$DRY_RUN" = "1" ]; then
  echo "[dry-run] would check gzip integrity for <backup>"
  echo "[dry-run] would verify SHA-256 checksum and manifest when present"
  exit 0
fi

if [ ! -f "$BACKUP_FILE" ]; then
  echo "Backup file not found: $BACKUP_FILE" >&2
  exit 1
fi

if ! gzip -t "$BACKUP_FILE"; then
  echo "Backup failed gzip integrity check." >&2
  exit 1
fi
echo "PASS gzip integrity"

NAME="$(basename "$BACKUP_FILE")"
CHECKSUM_FILE="$BACKUP_FILE.sha256"
if [ ! -f "$CHECKSUM_FILE" ] && [ -n "${BACKUP_DIR:-}" ] && [ -f "$BACKUP_DIR/$NAME.sha256" ]; then
  CHECKSUM_FILE="$BACKUP_DIR/$NAME.sha256"
fi

EXPECTED=""
if [ -f "$CHECKSUM_FILE" ]; then
  EXPECTED="$(awk '{print $1}' "$CHECKSUM_FILE")"
  ACTUAL="$(sha256sum "$BACKUP_FILE" | awk '{print $1}')"
  if [ "$EXPECTED" != "$ACTUAL" ]; then
    echo "Backup SHA-256 mismatch." >&2
    exit 1
  fi
  echo "PASS SHA-256 checksum"
elif [ "$ALLOW_MISSING" = "1" ]; then
  echo "WARN no checksum file found; verification allowed by configuration"
else
  echo "No checksum file found for this backup." >&2
  exit 1
fi

MANIFEST_FILE="$BACKUP_FILE.manifest.json"
if [ ! -f "$MANIFEST_FILE" ] && [ -n "${BACKUP_DIR:-}" ] && [ -f "$BACKUP_DIR/$NAME.manifest.json" ]; then
  MANIFEST_FILE="$BACKUP_DIR/$NAME.manifest.json"
fi

if [ -f "$MANIFEST_FILE" ]; then
  if [ -n "$EXPECTED" ] && ! grep -Fq "$EXPECTED" "$MANIFEST_FILE"; then
    echo "Backup manifest does not match the checksum." >&2
    exit 1
  fi
  echo "PASS backup manifest"
else
  echo "WARN no backup manifest found"
fi

echo "Backup verified: $BACKUP_FILE"
