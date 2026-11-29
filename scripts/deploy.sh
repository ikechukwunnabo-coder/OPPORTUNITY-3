#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ENV_FILE="$ROOT/.env.production"
if [ ! -f "$ENV_FILE" ]; then
  echo "Missing $ENV_FILE" >&2
  exit 1
fi
cd "$ROOT"
set -a
source "$ENV_FILE"
set +a
docker compose --env-file "$ENV_FILE" -f docker-compose.production.yml config --quiet
bash "$ROOT/scripts/backup.sh"
docker compose --env-file "$ENV_FILE" -f docker-compose.production.yml build
docker compose --env-file "$ENV_FILE" -f docker-compose.production.yml up -d
docker compose --env-file "$ENV_FILE" -f docker-compose.production.yml exec -T frontend sh -c 'for i in $(seq 1 30); do curl -fsS http://127.0.0.1/healthz && exit 0; sleep 2; done; exit 1'
docker compose --env-file "$ENV_FILE" -f docker-compose.production.yml exec -T backend sh -c "for i in \$(seq 1 30); do curl -fsS -H \"Host: $SERVER_NAME\" -H \"X-Forwarded-Proto: https\" http://127.0.0.1:8000/health/ && exit 0; sleep 2; done; exit 1"
if [ -n "${SERVER_NAME:-}" ]; then
  curl -fsS "https://${SERVER_NAME}/health/"
fi
