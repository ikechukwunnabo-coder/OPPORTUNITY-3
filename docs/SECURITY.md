# Security

Phase 6 security audit summary — 2026-11-28.

This is a point-in-time review, not a claim that the application is completely secure.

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

## Automated evidence

- `manage.py check`: no issues.
- `pytest --cov=apps`: `82` passed, `90%` total coverage.
- Frontend lint, typecheck, Vitest, coverage, build and Playwright E2E: passing.
- `npx playwright test --reporter=dot`: `100` passed, `2` skipped. Skips are the onboarding journey on non-Chromium projects.

## Residual risks

- Auth tokens are stored in browser `localStorage`; an XSS flaw could expose them. HttpOnly cookie auth would reduce this risk.
- Some permission helpers fail open when no business id is available; callers must continue to be reviewed for explicit scoping.
- Sync serializers still allow some server-controlled fields to be written by clients; tighten allowlists before exposing the API publicly.
- Password reset tokens are stored as plaintext UUIDs; hash them at rest and add one-time consumption checks in a future hardening pass.
- HTTPS termination, backup encryption, log retention, rate-limit backend and Docker hardening depend on the deployment environment; local Docker Desktop was unavailable during this audit.
- `bandit`, `pip-audit` and `safety` were not installed locally; dependency/static scan evidence is expected from CI rather than this local run.
- Manual Android Chrome and iPhone Safari device checklist remains outstanding; automated mobile emulation passed but real-device verification is not claimed.

See `docs/TESTING.md` for commands and results, and `docs/SYNC_PROTOCOL.md` for the manual sync checklist.
