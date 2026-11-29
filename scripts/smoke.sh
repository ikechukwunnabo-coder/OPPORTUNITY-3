#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

usage() {
  cat <<'EOF'
Usage: bash scripts/smoke.sh [--dry-run]

Runs post-deployment checks against a live frontend and backend.

Options:
  --dry-run   Print the planned checks without contacting endpoints
  -h, --help  Show this help

Environment:
  SMOKE_FRONTEND_URL    Public frontend origin (default: http://127.0.0.1)
  SMOKE_BACKEND_URL     Public backend origin (default: http://127.0.0.1:8000)
  SMOKE_TOKEN           Optional auth token for authenticated checks
  SMOKE_TOKEN_FILE      File containing the auth token (preferred for secrets)
  HEALTH_TIMEOUT_SECONDS  Per-request timeout (default: 5)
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
      SMOKE_FRONTEND_URL|SMOKE_BACKEND_URL|SMOKE_TOKEN|SMOKE_TOKEN_FILE|HEALTH_TIMEOUT_SECONDS)
        value="${value#\"}"
        value="${value%\"}"
        value="${value#\'}"
        value="${value%\'}"
        export "$key=$value"
        ;;
    esac
  done < "$file"
}

DRY_RUN=0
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

load_env "$ROOT/.env.production"

FRONTEND_URL="${SMOKE_FRONTEND_URL:-http://127.0.0.1}"
BACKEND_URL="${SMOKE_BACKEND_URL:-http://127.0.0.1:8000}"
TIMEOUT="${HEALTH_TIMEOUT_SECONDS:-5}"
FAILURES=()
TMP_BODY="$(mktemp)"
trap 'rm -f "$TMP_BODY"' EXIT

TOKEN=""
if [ -n "${SMOKE_TOKEN_FILE:-}" ]; then
  if [ ! -f "$SMOKE_TOKEN_FILE" ]; then
    echo "Smoke token file not found." >&2
    exit 1
  fi
  TOKEN="$(cat "$SMOKE_TOKEN_FILE")"
  TOKEN="${TOKEN%$'\n'}"
else
  TOKEN="${SMOKE_TOKEN:-}"
fi

AUTH_HEADERS=()
if [ -n "$TOKEN" ]; then
  AUTH_HEADERS=(-H "Authorization: Token $TOKEN")
fi

check() {
  local name="$1" url="$2" expected="$3" pattern="${4:-}"
  local code body
  shift 4 || true

  if [ "$DRY_RUN" = "1" ]; then
    echo "[dry-run] would check $name at <configured url> (expect HTTP $expected)"
    return 0
  fi

  code="$(curl -sS --connect-timeout 5 --max-time "$TIMEOUT" -o "$TMP_BODY" -w '%{http_code}' "$@" "$url" 2>/dev/null || true)"
  body="$(cat "$TMP_BODY" 2>/dev/null || true)"

  if [ "$code" != "$expected" ]; then
    FAILURES+=("$name returned HTTP ${code:-000} (expected $expected)")
    return 1
  fi

  if [ -n "$pattern" ] && ! printf '%s' "$body" | grep -Eq "$pattern"; then
    FAILURES+=("$name response failed body check")
    return 1
  fi

  echo "PASS $name"
}

check "frontend index" "$FRONTEND_URL/" 200 'id="root"'
for asset in manifest.webmanifest sw.js offline.html icons/smartbiz-icon-192.png icons/smartbiz-icon-512.png; do
  check "PWA asset $asset" "$FRONTEND_URL/$asset" 200
done
check "backend health" "$BACKEND_URL/health/" 200 '"status"[[:space:]]*:[[:space:]]*"ok"'
check "protected route rejects anonymous access" "$BACKEND_URL/api/auth/me/" 401

if [ -n "$TOKEN" ]; then
  check "authenticated profile" "$BACKEND_URL/api/auth/me/" 200 '"id"' "${AUTH_HEADERS[@]}"
  check "subscription status" "$BACKEND_URL/api/businesses/subscription/status/" 200 '"status"' "${AUTH_HEADERS[@]}"
else
  echo "SKIP authenticated checks (no smoke token configured)"
fi

if [ "$DRY_RUN" = "1" ]; then
  echo "[dry-run] no changes were made"
  exit 0
fi

if [ "${#FAILURES[@]}" -gt 0 ]; then
  for failure in "${FAILURES[@]}"; do
    echo "FAIL $failure" >&2
  done
  exit 1
fi

echo "All smoke checks passed."
