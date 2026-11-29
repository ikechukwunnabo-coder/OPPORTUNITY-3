# Production Deployment

Final go/no-go checklist: `docs/DEPLOYMENT_CHECKLIST.md`.

SMARTBIZ production uses a three-service Docker Compose stack:

- `frontend`: Nginx terminates TLS, serves the built React PWA, proxies `/api/`, `/health/` and `/admin/` to the backend, and serves static/media files from shared volumes.
- `backend`: Gunicorn serves Django over the internal Docker network only.
- `db`: PostgreSQL 16 is internal-only and has no published host port.

Secrets are read from `.env.production` at deploy time and are never committed.

## Prerequisites

- Ubuntu LTS VPS with Docker Engine and Docker Compose plugin.
- DNS A/AAAA record pointing the production hostname to the VPS.
- Firewall allowing only SSH, HTTP and HTTPS. PostgreSQL port `5432` must remain closed publicly.
- TLS full chain and private key placed in `infrastructure/tls/fullchain.pem` and `infrastructure/tls/privkey.pem`.
- SMTP credentials for password reset and account emails.

## Initial setup

```bash
cp .env.production.example .env.production
openssl rand -base64 48
```

Edit `.env.production` and replace every placeholder. At minimum set `SERVER_NAME`, `DJANGO_SECRET_KEY`, `DB_PASSWORD`, `DJANGO_ALLOWED_HOSTS`, `CORS_ALLOWED_ORIGINS`, `PASSWORD_RESET_URL_TEMPLATE`, TLS paths, and SMTP credentials.

Validate the Compose file before deployment:

```bash
docker compose --env-file .env.production -f docker-compose.production.yml config --quiet
```

## Pre-deployment verification

Run the complete local/CI gate before deploying:

```bash
cd frontend
npm ci
npm run lint
npm run typecheck
npm run test:coverage
npm run build
cd ..
cd backend
python -m pip install -r requirements.txt
python manage.py check
python manage.py makemigrations --check --dry-run
pytest --cov=apps
```

The CI workflow also runs Playwright E2E, `npm audit`, `pip-audit`, `bandit`, and production image/config validation.

## Deploy

```bash
SERVER_NAME=smartbiz.example.com bash scripts/deploy.sh
```

The deploy script:

1. Validates the production Compose configuration.
2. Creates a timestamped database backup.
3. Builds the production images.
4. Starts the stack with `docker compose up -d`.
5. Runs backend migrations and static collection through the backend entrypoint.
6. Waits for frontend and backend health endpoints.
7. Checks public HTTPS health when `SERVER_NAME` is exported.

## Post-deployment verification

Run and record all checks after deployment:

```bash
curl -I https://smartbiz.example.com/
curl -fsS https://smartbiz.example.com/health/
curl -fsS https://smartbiz.example.com/api/schema/
bash scripts/backup.sh
```

Also verify manually:

- Login and token-issued API requests succeed.
- PWA install prompt/app install works on Android Chrome and iPhone Safari.
- Offline transaction creation, browser refresh, reconnection and synchronisation work.
- Backups are created in `BACKUP_DIR` and can be restored in a staging environment.
- Logs are emitted as JSON through `docker compose --env-file .env.production -f docker-compose.production.yml logs`.

## Firewall and DNS

```bash
sudo ufw allow OpenSSH
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
sudo ufw status
```

Do not publish PostgreSQL. Keep `DB_HOST=db` and avoid adding a `ports:` mapping for the `db` service.

## Operations

```bash
docker compose --env-file .env.production -f docker-compose.production.yml ps
docker compose --env-file .env.production -f docker-compose.production.yml logs -f backend
docker compose --env-file .env.production -f docker-compose.production.yml logs -f frontend
docker compose --env-file .env.production -f docker-compose.production.yml restart backend
```

Application code upgrades use `bash scripts/deploy.sh` from the reviewed commit. Do not deploy development credentials or set `DJANGO_DEBUG=True`.

## Rollback

1. Stop accepting writes if the release is unsafe.
2. Restore the previous application commit or tag.
3. Run `bash scripts/deploy.sh`.
4. If data is affected, follow `docs/DISASTER_RECOVERY.md`.

No production deployment has been executed from this workspace. These files provide a verified configuration template and deployment procedure only; a successful deployment must be reported only after checks pass on the actual target environment.
