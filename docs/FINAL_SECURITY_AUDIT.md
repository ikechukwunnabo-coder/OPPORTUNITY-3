# Final Security Audit Summary

Audit date: 2026-11-29
Original audited commit: `2086ab3`
Updated evidence commit: `c1757f2`
Current state: per-business brand color settings (2026-11-30) on top of UI/UX polish and Phase 8 closure; CI run `46380894935` passed all four jobs for `c1757f2`.
Scope: authentication, authorisation, business isolation, application security, transport/deployment security controls. This is a point-in-time source and local-evidence review, not a penetration test and not a claim that SMARTBIZ is completely secure.

## Decision

**Conditional: application-code Phase 8 gaps, UI/UX polish and per-business brand color settings are closed and locally/CI verified; full production launch remains gated on externally executed deployment/restore/device evidence unless formally accepted.** No Critical application-code exploit was confirmed; `SEC-01` was fixed and retested in `73819fa`, and `SEC-02`–`SEC-13` plus `SYNC-02` are closed with local test evidence. UI/UX polish at `8ea1ba9` changed presentation and accessibility components; brand color settings at `c1757f2` added validated per-business color persistence and runtime CSS tokens available to all businesses. Authentication, authorisation, business isolation, token storage, CSP configuration and offline-store clearing are unchanged. Dynamic exploitation, real VPS TLS/firewall behaviour and SMTP delivery were not performed. Current CI evidence is run `46380894935`; historical runs `46266692336`, `46268432060`, `46273766733`, `46275437264`, `46316946026` and `46370013835` are valid only for their commits.

## Verified controls

- API uses token-only DRF authentication; session cookie cannot authenticate API requests: `backend/config/settings.py:120-126`, `backend/apps/accounts/test_security.py:28-35`.
- Token expiry deletes the token; logout and password reset revoke tokens: `backend/apps/accounts/authentication.py:9-16`, `backend/apps/accounts/views.py:72-78`, `:141-152`, `backend/apps/accounts/test_security.py:15-25`, `:58-80`.
- Password reset is single-use, expires after one hour and uses the configured frontend URL: `backend/apps/accounts/views.py:81-154`, `backend/apps/accounts/test_security.py:39-95`.
- CORS allowlist, production SSL redirect, HSTS and secure cookies are configured: `backend/config/settings.py:169-199`.
- Nginx TLS, HSTS and security headers are configured: `infrastructure/nginx/production.conf.template:12-27`.
- Business scoping exists on viewsets and writes: `backend/apps/common/viewsets.py:4-19`, `backend/apps/common/serializers.py:26-72`.
- Cross-business denial tests exist for reports, audit, sync and sales: `backend/apps/reports/test_api.py:212-226`, `backend/apps/audit/test_api.py:72-104`, `backend/apps/synchronization/test_api.py:119-161`, `backend/apps/sales/test_api.py:155-193`.
- CSV export is server-side business/date filtered and uses a slug-derived filename: `backend/apps/reports/views.py:63-104`, `backend/apps/reports/test_api.py:338-363`.
- Audit-log redaction helper and test exist: `backend/apps/common/services.py:10-35`, `backend/apps/common/test_security.py:7-35`.
- No real secrets are tracked; `.gitignore:12-17` excludes `.env`, TLS material and backups.
- Production DB and backend are internal-only; backend container is non-root with `no-new-privileges`: `docker-compose.production.yml:17-18`, `:81-85`, `infrastructure/docker/backend.production.Dockerfile:13-17`.

## Findings

| ID | Severity | Finding | Evidence | Status |
|---|---|---|---|---|
| SEC-01 | High | Sale/payment serializers expose writable `business`, `customer`, `sale`, `supplier` and `created_by` fields, and the viewsets have no update guard. A member can PATCH an owned sale/payment to reference a foreign customer/sale, contaminating their own reports and potentially affecting victim balances. | `backend/apps/sales/serializers.py`; `backend/apps/sales/test_api.py` | Fixed in `73819fa`; cross-business PATCH regression tests pass |
| SEC-02 | Medium | Roles were defined but not enforced; any active member, including a viewer, could mutate financial records. | `backend/apps/common/permissions.py`; `backend/apps/common/test_roles.py` | Closed; locally verified |
| SEC-03 | Medium | Password validators were configured but registration/reset only enforced `min_length=8`. | `backend/config/settings.py`; `backend/apps/accounts/serializers.py`; `backend/apps/accounts/test_security.py` | Closed; locally verified |
| SEC-04 | Medium | Email verification was inoperative: no verification email was sent and no endpoint gated on `email_verified`. | `backend/apps/accounts/services.py`; `backend/apps/accounts/views.py`; `frontend/src/pages/auth/EmailVerificationScreen.tsx` | Closed; locally verified; SMTP delivery on VPS external |
| SEC-05 | Medium | Offline logout left residual IndexedDB business data and pending operations; server token could remain valid if logout API failed. | `frontend/src/auth/AuthProvider.tsx`; `frontend/src/lib/apiClient.ts`; `frontend/src/offline/store.ts` | Closed; locally verified |
| SEC-06 | Medium | Throttles used LocMemCache with 3 Gunicorn workers (per-process counters, multiplied limits); no account-scoped lockout existed. | `backend/config/settings.py`; `backend/apps/accounts/throttles.py`; `docker-compose.production.yml` | Closed; locally verified; runtime multi-worker behaviour external |
| SEC-07 | Medium | No Content-Security-Policy while tokens are stored in `localStorage`. | `infrastructure/nginx/production.conf.template:28`; `backend/config/middleware.py`; `backend/config/test_security.py` | Closed; locally verified; token still in `localStorage` |
| SEC-08 | Medium | Password-reset tokens were plaintext UUIDs in the database and URLs, creating history/referrer/log leakage risk. | `backend/apps/accounts/tokens.py`; `backend/apps/accounts/migrations/0002_hash_password_reset_token.py`; `frontend/src/pages/auth/ResetPasswordScreen.tsx` | Closed; locally verified |
| SEC-09 | Low | CSV formula injection via raw `reference` and `customer.name` values beginning with `=`, `+`, `-` or `@`. | `backend/apps/reports/views.py`; `backend/apps/reports/test_api.py:375` | Closed; locally verified |
| SEC-10 | Low | Malformed `?business=` values could yield 500 on viewsets using plain `IsBusinessMember`. | `backend/apps/common/permissions.py`; `backend/apps/common/test_permissions.py` | Closed; locally verified |
| SEC-11 | Low | Django admin was publicly proxied and OpenAPI/Swagger/Redoc were `AllowAny`. | `backend/config/urls.py:39-49`; `infrastructure/nginx/production.conf.template` | Closed; locally verified; runtime exposure external |
| SEC-12 | Low | Static/dependency scan configuration existed but no standalone report artifact was committed. | `.github/workflows/ci.yml:77-91`; `frontend/package.json:18` | Configured; current CI run `46380894935` green |
| SEC-13 | Low | Business/settings PATCH logged raw `request.data`; no auth-failure audit events; `X-Forwarded-For` was used unvalidated; JSON formatter emitted tracebacks. | `backend/apps/common/services.py`; `backend/config/log_formatters.py`; `backend/apps/businesses/views.py` | Closed; locally verified |

## Explicit status separation

- **Verified locally for Phase 8 closure:** SEC-02–SEC-13 and SYNC-02 source/test/config controls, tracked secret hygiene, local security tests, and the `131` backend / `59` frontend unit results. SEC-01 regression coverage was verified earlier at `73819fa`.
- **Verified at brand color settings commit `c1757f2`:** frontend lint/typecheck, `10` files / `63` tests, coverage, build and `check:bundle` passed locally/CI; automated axe passed on 17 routes across Chromium, Android and WebKit; backend checks and `132` tests / `91%` coverage passed; CI run `46380894935` passed all four jobs with `124` E2E passed / `8` skipped. UI/UX polish at `8ea1ba9` was verified by historical run `46316946026`.
- **Historical CI only:** scan/test success in runs `46266692336` and `46273766733`, with `46268432060` and `46275437264` also commit-scoped.
- **Assumed, not verified:** production values from `.env.production.example` and Nginx/Django templates are applied on the real VPS.
- **NOT executed:** dynamic exploitation of the findings, real SMTP verification delivery, runtime effect of Redis throttles/lockout and CSP on the target environment, real TLS/firewall behaviour, production HTTPS/auth/PWA/offline checks, backup restoration/RPO/RTO, production log retention, real-device and manual accessibility checks, and production-like profiling.

## Required before full production launch (external or formal acceptance)

SEC-01 is closed in `73819fa`, and SEC-02–SEC-13 plus SYNC-02 are closed with local evidence. The following remain required for a full launch decision; none is claimed as verified here:

1. Execute and verify real VPS deployment with TLS, DNS, firewall, secrets, HTTPS/auth/PWA/offline checks.
2. Complete a real backup restore drill with RPO/RTO approval.
3. Verify runtime Redis throttles/lockout, CSP and SMTP delivery in the deployed environment.
4. Complete physical-device checks, manual accessibility audit and Lighthouse/production-like profiling.
5. Provide real billing/payment-provider integration or formally accept its absence as a scope limitation.
6. Confirm CI scan artifact and bundle-gate status for the reviewed commit; current repository baseline is `c1757f2` with CI run `46380894935` green, while target-environment runtime behaviour remains external.
7. Accept the remaining `localStorage` token residual risk.
