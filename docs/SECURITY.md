# Security

Phase 6 hardening summary — 2026-11-28. Final Phase 8 audit: `docs/FINAL_SECURITY_AUDIT.md`.
Current state — per-business brand color settings (`c1757f2`, 2026-11-30) on top of UI/UX polish and Phase 8 closure; CI run `46380894935` passed all four jobs for `c1757f2`.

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
- CI artifacts for JUnit, coverage, `pip-audit.json` and `bandit.json`, plus `check:bundle`, are configured; current CI status is tracked by run `46380894935` for `c1757f2`.
- UI/UX polish at `8ea1ba9` and brand color settings at `c1757f2` did not change authentication, authorisation, business isolation, token storage, CSP configuration or offline-store clearing. Brand color settings use server-validated hex values and runtime CSS variables; the existing CSP `style-src-attr 'unsafe-inline'` exception remains attributable to the onboarding progress bar, mini bar chart and brand color preview.

## Brand color settings evidence (`c1757f2`)

- Frontend lint/typecheck, `10` test files / `63` tests, coverage, build and `check:bundle` passed; local bundle was `651.6 KiB` Raw / `190.7 KiB` Gzip vs `260 KiB` limit.
- Automated axe coverage passed on 17 routes across Chromium, Android and WebKit in CI E2E.
- CI run `46380894935` passed `frontend`, `backend`, `production` and `e2e`; E2E was `124` passed / `8` skipped (3.0m test time, 4m28s job).
- Backend checks passed with `132` tests / `91%` coverage and one new settings migration; security controls are unchanged.

## UI/UX polish evidence (`8ea1ba9`)

- Frontend lint/typecheck and `npm test` (`9` files / `59` tests) passed after the final contrast and label fixes.
- Automated axe coverage passed on 17 routes across Chromium, Android and WebKit in CI E2E; targeted local dashboard axe also passed.
- CI run `46316946026` passed `frontend`, `backend`, `production` and `e2e`; E2E was `124` passed / `8` skipped.
- Backend security controls and test results were unchanged from Phase 8 closure (`131` passed, `91%` coverage).

## Automated evidence

Final local verification after Phase 8 closure:

- From `backend`: `python manage.py check` — no issues; `python manage.py makemigrations --check --dry-run` — no changes.
- From `backend`: `pytest --cov=apps --cov-report=term-missing` — `131` passed, `91%` coverage.
- From `frontend`: lint, typecheck, `npm test` (`10` files / `63` tests), coverage, build and CI `check:bundle` passed; local bundle observation `651.6 KiB` Raw / `190.7 KiB` Gzip vs `260 KiB` limit.
- Current CI E2E at `c1757f2`: `124` passed, `8` skipped (3.0m test time, 4m28s job) in run `46380894935`. Earlier UI polish CI E2E at `8ea1ba9` was `124` passed / `8` skipped in run `46316946026`. Phase 8 closure local E2E output: `C:\Users\SOLUTION\.local\share\opencode\tool-output\tool_228862b150016E38yYlKatKjdS`. A later repeated local WebKit registration attempt was throttled by the backend, but that test passed in clean CI.
- Historical CI runs `46266692336`, `46268432060`, `46273766733` and `46275437264` passed their configured jobs, but are valid only for their commits.

## Residual risks and accepted external gates

- Auth tokens remain in browser `localStorage`; CSP is now a second layer but HttpOnly cookie auth would further reduce XSS exposure.
- Production deployment is not executed here; real HTTPS, TLS, firewall, secrets handling, auth/PWA/offline behaviour, backup restoration, log retention and Docker hardening must be verified on the VPS.
- TLS certificates and SMTP credentials must be provisioned on the VPS; only placeholders are committed in `.env.production.example`.
- Dependency/static scan evidence is configured as CI artifacts; current CI run `46380894935` passed for `c1757f2`, and local `bandit`, `pip-audit` and `safety` runs were not performed.
- Real-device Android Chrome/iOS Safari checks, manual keyboard/screen-reader/zoom audit and Lighthouse/production-like profiling remain unexecuted.
- Real billing/payment-provider integration is not implemented and is accepted as a scope limitation for repository closure.

See `docs/TESTING.md` for commands and results, and `docs/SYNC_PROTOCOL.md` for the manual sync checklist.
