# Deployment

Final go/no-go checklist: `docs/DEPLOYMENT_CHECKLIST.md`.

- Local development infrastructure: `docker-compose.yml`.
- Production deployment procedure: `docs/PRODUCTION_DEPLOYMENT.md`.
- Backup, restore and incident recovery: `docs/DISASTER_RECOVERY.md`.

Production uses `docker-compose.production.yml`, `infrastructure/docker/backend.production.Dockerfile`, `infrastructure/docker/frontend.production.Dockerfile` and `infrastructure/nginx/production.conf.template`.

No production deployment is claimed until the verification steps in `docs/PRODUCTION_DEPLOYMENT.md` pass on the actual target environment.
