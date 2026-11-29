# Security

Phase 6 hardening summary — 2026-11-28. Final Phase 8 audit: `docs/FINAL_SECURITY_AUDIT.md`.

This is a point-in-time review, not a claim that the application is completely secure. Overall launch decision: `docs/PRODUCTION_READINESS_REPORT.md`.

## Hardened controls

- DRF uses only `apps.accounts.authentication.ExpiringTokenAuthentication`; session authentication is disabled.
- Access tokens expire after `AUTH_TOKEN_TTL_SECONDS=86400` and password reset links after `PASSWORD_RESET_TIMEOUT_SECONDS=3600`.
- Production settings force `DEBUG=False`, configure `ENVIRONMENT`/`IS_PRODUCTION`, secure cookies, HSTS, frame options and referrer policy.
- Scoped throttle rates protect registration, login, token and password-reset endpoints.
- Audit logs redact sensitive keys through `sanitize_changes()` before `AuditLog` persistence.
- Business isolation remains enforced server-side with `IsBusinessMember`, `BusinessScopedViewSetMixin` and `BusinessWritableSerializerMixin`.
- Cross-business denial is covered by backend tests and the `cross-business-access` E2E journey.
- CSV export is business-scoped and uses a date-filtered server query with a safe download filename derived from `business.slug`.
- CI installs `pip-audit`, `bandit` and `npm audit` tooling alongside the normal test gates.
- `pip-audit` initially flagged `pytest 8.4.2` (`PYSEC-2026-1845`); `backend/requirements.txt` now pins `pytest 9.0.3`.
- Production Compose keeps PostgreSQL and Gunicorn on an internal Docker network with no published database or backend ports.
- Nginx terminates TLS, redirects HTTP, sets HSTS and security headers, proxies with `X-Forwarded-Proto: https`, and serves static/media from shared volumes.
- `/health/` verifies database connectivity and application logs are JSON-formatted through `config/log_formatters.JsonFormatter`.
- `scripts/deploy.sh`, `scripts/backup.sh`, and `scripts/restore.sh` provide pre-deploy backup, guarded restore, and health verification.

## Automated evidence

- `manage.py check`: no issues.
- `pytest --cov=apps`: `88` passed, `90%` total coverage after P0 closure.
- Frontend lint, typecheck, `40` Vitest tests, coverage, build and Playwright E2E: passing.
- `npm run test:e2e`: `100` passed, `2` skipped. Skips are the onboarding journey on non-Chromium projects.
- CI run `46273766733` validated `docker-compose.production.yml`, built both production images and ran all scan/test jobs successfully.

## Residual risks

- Auth tokens are stored in browser `localStorage`; an XSS flaw could expose them. HttpOnly cookie auth would reduce this risk.
- Some permission helpers fail open when no business id is available; callers must continue to be reviewed for explicit scoping.
- Sync serializers still allow some server-controlled fields to be written by clients; tighten allowlists before exposing the API publicly.
- Password reset tokens are stored as plaintext UUIDs; hash them at rest and add one-time consumption checks in a future hardening pass.
- Production deployment templates are prepared but not executed here; actual HTTPS, firewall, backup restoration, log retention, rate-limit backend and Docker hardening must be verified on the VPS.
- TLS certificates and SMTP credentials must be provisioned on the VPS; only placeholders are committed in `.env.production.example`.
- `bandit`, `pip-audit` and `safety` were not installed locally; dependency/static scan evidence is expected from CI rather than this local run.
- Manual Android Chrome and iPhone Safari device checklist remains outstanding; automated mobile emulation passed but real-device verification is not claimed.

See `docs/TESTING.md` for commands and results, and `docs/SYNC_PROTOCOL.md` for the manual sync checklist.
