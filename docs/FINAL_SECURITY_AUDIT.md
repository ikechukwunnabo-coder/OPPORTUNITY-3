# Final Security Audit Summary

Audit date: 2026-11-29
Original audited commit: `2086ab3`
Updated evidence commit: `73819fa`
Scope: authentication, authorisation, business isolation, application security, transport/deployment security controls. This is a point-in-time source and CI-evidence review, not a penetration test and not a claim that SMARTBIZ is completely secure.

## Decision

**Not ready for release.** No Critical application-code exploit was confirmed, and the High authorisation/isolation defect `SEC-01` is fixed and retested in `73819fa`. Several Medium authentication/application-security gaps remain open. Dynamic exploitation, real VPS TLS/firewall behaviour and CI scan logs were not independently re-run during the original audit; CI runs `46266692336` and `46273766733` passed all configured scan steps.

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
| SEC-02 | Medium | Roles exist but are not enforced; any active member, including a viewer, can mutate financial records. | `backend/apps/businesses/models.py:59-67`; `backend/apps/common/permissions.py:42-46` | Open; source-verified |
| SEC-03 | Medium | API password validators are configured but registration/reset only enforce `min_length=8`; weak 8+ character passwords are accepted. | `backend/config/settings.py:95-100`; `backend/apps/accounts/serializers.py:16-22`, `:33-34`, `:52-59` | Open |
| SEC-04 | Medium | Email verification is inoperative: no verification email is sent and no endpoint gates on `email_verified`. | `backend/apps/accounts/views.py:38-49`; `backend/apps/accounts/models.py:13`; `frontend/src/pages/auth/EmailVerificationScreen.tsx:42` | Open |
| SEC-05 | Medium | Offline logout leaves residual access: token/user are cleared but IndexedDB business data and pending operations are not, and server token remains valid until TTL if the logout API fails. | `frontend/src/lib/apiClient.ts:51-55`; `frontend/src/auth/AuthProvider.tsx:64-80`; `frontend/src/offline/store.ts:29-104` | Open |
| SEC-06 | Medium | Throttles use LocMemCache with 3 Gunicorn workers, so counters are per-process and limits are multiplied; no per-account lockout exists. | `backend/config/settings.py:134-146`; `docker-compose.production.yml:59-60`; `backend/apps/accounts/throttles.py:4-25` | Open; multi-worker behaviour untested |
| SEC-07 | Medium | No Content-Security-Policy while tokens are stored in `localStorage`; any XSS yields token theft without a second layer. | `infrastructure/nginx/production.conf.template:23-27`; `frontend/src/lib/apiClient.ts:43-49` | Open |
| SEC-08 | Medium | Password-reset tokens are plaintext UUIDs in the database and URLs, creating history/referrer/log leakage risk. Entropy/expiry/single-use mitigate but do not remove it. | `backend/apps/accounts/models.py:14`; `backend/apps/accounts/views.py:92-94`; `frontend/src/pages/auth/ResetPasswordScreen.tsx:23-34` | Open |
| SEC-09 | Low | CSV formula injection via raw `reference` and `customer.name` values beginning with `=`, `+`, `-` or `@`. | `backend/apps/reports/views.py:80-98`; `backend/apps/sales/serializers.py:89`; `backend/apps/customers/serializers.py:47` | Open |
| SEC-10 | Low | Malformed `?business=` values can yield 500 on viewsets using plain `IsBusinessMember`. | `backend/apps/common/permissions.py:22-26`, `:42-46`; guards exist only in `backend/apps/expenses/views.py:16-21`, `backend/apps/reports/views.py:26-31`, `backend/apps/businesses/views.py:33-40` | Open; HTTP response untested |
| SEC-11 | Low | Django admin is publicly proxied and OpenAPI/Swagger/Redoc are `AllowAny`. | `backend/config/urls.py:17-21`; `infrastructure/nginx/production.conf.template:78-86` | Open; restrict before launch |
| SEC-12 | Low | Static/dependency scan configuration exists and CI passed, but local scanners are unavailable and no standalone scan report is committed. | `.github/workflows/ci.yml:27`, `:68-70`; CI run `46266692336` | Config verified; local evidence unavailable |
| SEC-13 | Low | Business/settings PATCH logs raw `request.data`; no auth-failure audit events; `X-Forwarded-For` is used unvalidated; JSON formatter emits tracebacks. | `backend/apps/businesses/views.py:146-154`, `:172-180`; `backend/apps/common/services.py:10-35`, `:60-61`; `backend/config/log_formatters.py:14-15` | Open |

## Explicit status separation

- **Verified by source/test/config:** controls and findings above, tracked secret hygiene, CI step success in runs `46266692336` and `46273766733`, and SEC-01 regression coverage after P0 closure.
- **Assumed:** production values from `.env.production.example` and Nginx/Django templates are applied on the real VPS.
- **Untested:** dynamic exploitation of SEC-10, runtime effect of SEC-05/SEC-06/SEC-08 on the target environment, real TLS/firewall behaviour, backup restoration, and production log retention. SEC-01 is fixed but was not dynamically exploited before or after the fix.

## Required before release

SEC-01 is closed in `73819fa`: related IDs are read-only/server-derived and cross-business PATCH attempts are regression-tested. The following remain required:

1. Enforce roles on all financial mutations and exports.
2. Enforce Django password validators in registration/reset and make email verification functional or remove the claim.
3. Clear IndexedDB on logout/expiry and invalidate server tokens correctly.
4. Add shared cache (for example Redis) for throttles and per-account lockout.
5. Add CSP and move tokens to httpOnly, Secure, SameSite cookies where practical.
6. Escape CSV formula-leading fields and harden business-ID parsing.
7. Restrict or authenticate admin/docs exposure and add auth-failure audit events.
