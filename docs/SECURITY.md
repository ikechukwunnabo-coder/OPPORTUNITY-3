# Security

Phase 6 hardening summary — 2026-11-28. Final Phase 8 audit: `docs/FINAL_SECURITY_AUDIT.md`.
Current state — Phase 8 closure (2026-11-29) — implementation and final local verification; CI status is tracked by GitHub Actions for the closure commit.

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

## Phase 8 closure controls (implemented, locally verified)

- Role-scoped permissions (`backend/apps/common/permissions.py`) enforce viewer/cashier/accountant/manager/admin/owner boundaries on mutations, exports and settings; role regression tests are in `backend/apps/common/test_roles.py`.
- Django password validators are applied in registration and password reset (`backend/apps/accounts/serializers.py`); weak-password rejection is tested.
- Verification email delivery, resend and single-use verification endpoint are implemented (`backend/apps/accounts/services.py`, `backend/apps/accounts/views.py`); verification links are delivered via fragment, not query string.
- Password-reset tokens are hashed at rest (`backend/apps/accounts/tokens.py`, `0002_hash_password_reset_token`) and arrive in a URL fragment.
- Redis is configured as the shared cache in production Compose; login/password-reset throttles are email-fingerprint scoped with lockout responses (`backend/config/settings.py`, `backend/apps/accounts/throttles.py`).
- CSP is set by Nginx and Django middleware with relaxed paths limited to admin/docs (`infrastructure/nginx/production.conf.template`, `backend/config/middleware.py`).
- CSV exports neutralise formula-leading values; business-ID parsing is normalised in the permission helper; auth-failure audit events and recursive request-data redaction are implemented (`backend/apps/common/services.py`, `backend/config/log_formatters.py`).
- Django admin and API docs are disabled in production unless explicitly enabled by flag; Compose adds log rotation plus alert/smoke script harnesses.
- Offline stores are cleared on logout, token expiry and user change; offline sales use stock snapshot version/freshness checks, local shadow stock, an oversell guard and stale-sale conflict UI.
- `SYNC-02` is closed: `startSyncEngine()` calls `recoverStaleSyncingOperations()` at startup to reset stale `syncing` operations to `pending` with a recovery message; operations at or above `MAX_SYNC_ATTEMPTS = 5` are marked `failed` with an explicit message, `runSync()` stops at the limit, and `queueRetry()` resets `attempts` to `0`. Two local regression tests cover recovery/retry and the retry limit.
- Consent timestamps, privacy export/anonymise endpoints and Terms/Privacy pages are implemented; subscription status and entitlement enforcement are server-side. Billing/provider integration remains an accepted scope limitation.
- CI artifacts for JUnit, coverage, `pip-audit.json` and `bandit.json`, plus `check:bundle`, are configured; CI status is tracked by GitHub Actions for the closure commit.

## Automated evidence

Final local verification after Phase 8 closure:

- From `backend`: `python manage.py check` — no issues; `python manage.py makemigrations --check --dry-run` — no changes.
- From `backend`: `pytest --cov=apps --cov-report=term-missing` — `131` passed, `91%` coverage.
- From `frontend`: `npm run lint`, `npm run typecheck` — passed; `npm test` — `9` test files / `59` tests passed; `npm run build` — passed with non-fatal zod Rollup comment warnings and a Vite chunk >500 kB warning; `npm run check:bundle` — passed (`3` files, Raw `625.8 KiB`, Gzip `185.0 KiB` vs `260 KiB` limit).
- From `frontend` with `E2E_PYTHON=python` and `DJANGO_DEV_PORT=8001`: `npm run test:e2e` — `124` passed, `8` skipped (10.0m); output `C:\Users\SOLUTION\.local\share\opencode\tool-output\tool_228862b150016E38yYlKatKjdS`.
- Historical CI runs `46266692336`, `46268432060`, `46273766733` and `46275437264` passed their configured jobs, but are valid only for their commits. CI status for the closure commit is tracked by GitHub Actions.

## Residual risks and accepted external gates

- Auth tokens remain in browser `localStorage`; CSP is now a second layer but HttpOnly cookie auth would further reduce XSS exposure.
- Production deployment is not executed here; real HTTPS, TLS, firewall, secrets handling, auth/PWA/offline behaviour, backup restoration, log retention and Docker hardening must be verified on the VPS.
- TLS certificates and SMTP credentials must be provisioned on the VPS; only placeholders are committed in `.env.production.example`.
- Dependency/static scan evidence is configured as CI artifacts; CI status is tracked by GitHub Actions for the closure commit, and local `bandit`, `pip-audit` and `safety` runs were not performed.
- Real-device Android Chrome/iOS Safari checks, manual keyboard/screen-reader/zoom audit and Lighthouse/production-like profiling remain unexecuted.
- Real billing/payment-provider integration is not implemented and is accepted as a scope limitation for repository closure.

See `docs/TESTING.md` for commands and results, and `docs/SYNC_PROTOCOL.md` for the manual sync checklist.
