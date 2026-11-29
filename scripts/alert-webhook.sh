#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

usage() {
  cat <<'EOF'
Usage: bash scripts/alert-webhook.sh [options]

Options:
  --severity LEVEL   Alert severity (default: info)
  --source NAME      Alert source (default: smartbiz)
  --message TEXT     Alert message; read from stdin when omitted
  --dry-run          Print the payload without sending it
  -h, --help         Show this help

Environment:
  ALERT_WEBHOOK_URL       HTTPS endpoint that accepts a JSON POST
  ALERT_WEBHOOK_URL_FILE  File containing the endpoint (preferred for secrets)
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
      ALERT_WEBHOOK_URL|ALERT_WEBHOOK_URL_FILE)
        value="${value#\"}"
        value="${value%\"}"
        value="${value#\'}"
        value="${value%\'}"
        export "$key=$value"
        ;;
    esac
  done < "$file"
}

json_escape() {
  local value="$1"
  value="${value//\\/\\\\}"
  value="${value//\"/\\\"}"
  value="${value//$'\n'/\\n}"
  value="${value//$'\r'/\\r}"
  printf '%s' "$value"
}

SEVERITY="${SEVERITY:-info}"
SOURCE="${SOURCE:-smartbiz}"
MESSAGE="${MESSAGE:-}"
DRY_RUN=0

while [ "$#" -gt 0 ]; do
  case "$1" in
    --severity)
      SEVERITY="${2:?--severity requires a value}"
      shift 2
      ;;
    --source)
      SOURCE="${2:?--source requires a value}"
      shift 2
      ;;
    --message)
      MESSAGE="${2:?--message requires a value}"
      shift 2
      ;;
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

if [ -z "$MESSAGE" ] && [ ! -t 0 ]; then
  MESSAGE="$(cat)"
fi

if [ -z "$MESSAGE" ]; then
  echo "An alert message is required." >&2
  exit 2
fi

load_env "$ROOT/.env.production"

WEBHOOK=""
if [ -n "${ALERT_WEBHOOK_URL_FILE:-}" ]; then
  if [ ! -f "$ALERT_WEBHOOK_URL_FILE" ]; then
    echo "Alert webhook file not found." >&2
    exit 1
  fi
  WEBHOOK="$(cat "$ALERT_WEBHOOK_URL_FILE")"
  WEBHOOK="${WEBHOOK%$'\n'}"
else
  WEBHOOK="${ALERT_WEBHOOK_URL:-}"
fi

PAYLOAD="$(printf '{"service":"smartbiz","severity":"%s","source":"%s","message":"%s","timestamp":"%s"}' \
  "$(json_escape "$SEVERITY")" \
  "$(json_escape "$SOURCE")" \
  "$(json_escape "$MESSAGE")" \
  "$(date -u +%Y-%m-%dT%H:%M:%SZ)")"

if [ "$DRY_RUN" = "1" ]; then
  echo "[dry-run] severity=$SEVERITY source=$SOURCE"
  echo "[dry-run] message=$MESSAGE"
  if [ -n "$WEBHOOK" ]; then
    echo "[dry-run] webhook=<configured>"
  else
    echo "[dry-run] webhook=<not configured>"
  fi
  echo "[dry-run] payload=$PAYLOAD"
  exit 0
fi

if [ -z "$WEBHOOK" ]; then
  echo "No alert webhook configured; skipping delivery." >&2
  exit 0
fi

if ! curl -fsS --connect-timeout 5 --max-time 10 -H 'Content-Type: application/json' -d "$PAYLOAD" "$WEBHOOK" >/dev/null; then
  echo "Alert delivery failed." >&2
  exit 1
fi

echo "Alert delivered."
