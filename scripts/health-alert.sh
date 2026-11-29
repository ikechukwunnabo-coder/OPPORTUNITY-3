#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

usage() {
  cat <<'EOF'
Usage: bash scripts/health-alert.sh [--dry-run]

Checks backend and frontend health endpoints and sends one alert on failure.

Options:
  --dry-run   Print planned checks without contacting endpoints or sending alerts
  -h, --help  Show this help

Environment:
  HEALTH_BACKEND_URL   Backend health URL (default: http://127.0.0.1:8000/health/)
  HEALTH_FRONTEND_URL  Frontend health URL (default: http://127.0.0.1/healthz)
  HEALTH_TIMEOUT_SECONDS  Per-request timeout (default: 5)
  ALERT_WEBHOOK_URL or ALERT_WEBHOOK_URL_FILE  Alert destination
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
      HEALTH_BACKEND_URL|HEALTH_FRONTEND_URL|HEALTH_TIMEOUT_SECONDS|ALERT_WEBHOOK_URL|ALERT_WEBHOOK_URL_FILE)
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

BACKEND_URL="${HEALTH_BACKEND_URL:-http://127.0.0.1:8000/health/}"
FRONTEND_URL="${HEALTH_FRONTEND_URL:-http://127.0.0.1/healthz}"
TIMEOUT="${HEALTH_TIMEOUT_SECONDS:-5}"
FAILURES=()

check_endpoint() {
  local name="$1" url="$2" expect_backend_json="$3"
  local response body code

  if [ "$DRY_RUN" = "1" ]; then
    echo "[dry-run] would check $name at <configured url>"
    return 0
  fi

  response="$(curl -sS --connect-timeout 5 --max-time "$TIMEOUT" -w $'\n%{http_code}' "$url" 2>/dev/null || true)"
  code="${response##*$'\n'}"
  body="${response%$'\n'*}"

  if [ "$code" != "200" ]; then
    FAILURES+=("$name returned HTTP ${code:-000}")
    return 1
  fi

  if [ "$expect_backend_json" = "1" ] && ! printf '%s' "$body" | grep -Eq '"status"[[:space:]]*:[[:space:]]*"ok"'; then
    FAILURES+=("$name reported unhealthy")
    return 1
  fi

  echo "PASS $name"
}

check_endpoint "backend health" "$BACKEND_URL" 1 || true
check_endpoint "frontend health" "$FRONTEND_URL" 0 || true

if [ "${#FAILURES[@]}" -eq 0 ]; then
  if [ "$DRY_RUN" = "1" ]; then
    echo "[dry-run] no alerts would be sent"
  else
    echo "All health checks passed."
  fi
  exit 0
fi

MESSAGE="Health checks failed: $(IFS='; '; printf '%s' "${FAILURES[*]}")"
echo "FAIL $MESSAGE" >&2

if [ "$DRY_RUN" = "1" ]; then
  echo "[dry-run] would send alert: $MESSAGE"
  exit 1
fi

bash "$ROOT/scripts/alert-webhook.sh" --severity critical --source health --message "$MESSAGE" || true
exit 1
