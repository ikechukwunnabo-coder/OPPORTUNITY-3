# Recommended Post-Launch Improvements

Date: 2026-11-29
Original audit commit: `2086ab3`
Updated evidence commit: `c1757f2`
Current state: per-business brand color settings (2026-11-30) on top of UI/UX polish and Phase 8 closure; CI run `46380894935` passed all four jobs for `c1757f2`.

Items marked **P0** are pre-launch blockers and are not optional post-launch polish. Items marked **P1/P2** are recommended after a controlled pilot or general availability.

## P0 — status after `73819fa`

Closed and verified in historical CI run `46273766733` (valid only for that commit):

1. **SEC-01**: sale/payment related IDs are read-only or server-derived; cross-business PATCH tests pass.
2. **FIN-01**: sale payment validation locks the sale row, a DB constraint prevents `paid_amount > total_amount`, and a race test passes.
3. **INV-01**: opening stock is created through `InventoryMovement` with ledger reconciliation tests.
4. **SYNC-01**: offline ACKs use canonical UUID/server IDs and rejected ACKs surface as conflicts.
5. **FIN-02**: the exact Prompt 12 business scenario is automated and asserts all expected ₦ values, stock, profit, duplicate prevention and audit behaviour.

Closed in Phase 8 closure and locally verified (Phase 8 baseline: frontend `9` files / `59` tests; backend `131` tests / `91%`; E2E `124` passed / `8` skipped; current baseline at `c1757f2`: frontend `10` files / `63` tests; backend `132` tests / `91%`; E2E `124` passed / `8` skipped):

1. **SEC-02–SEC-13**: role enforcement, password validation, verification email sending, offline cache clearing, Redis/shared cache and throttles/lockout, CSP, hashed reset tokens with fragment delivery, CSV formula neutralisation, malformed business-ID validation, admin/docs exposure controls, CI scan artifacts, recursive log sanitisation and trusted-proxy IP handling.
2. **INV-02 / offline UX**: stock snapshot version/freshness metadata, local shadow stock, oversell guard, stale-sale conflicts and conflict UI; PWA manifest, sw v2, offline page and icons; touch targets/focus states, dashboard shortcuts, offline expense queue and expenses in reports.
3. **SUB-01 / SUB-02**: seeded plans, finite trial expiry, subscription status endpoint, server-side entitlement enforcement and minimal plan UI. Billing/payment-provider integration is NOT implemented and remains an accepted scope limitation.
4. **LEGAL-01**: Terms/Privacy pages, registration consent timestamps, privacy export/anonymise endpoints and settings UI.
5. **OPS / DEP / UX-04**: Compose log rotation, alert and smoke scripts, backup checksum/integrity verification, restore preflight/dry-run, large-data seed command, expanded perf spec and bundle-size gate (Phase 8 baseline `625.8 KiB` Raw / `185.0 KiB` Gzip; current UI polish observation `642.0 KiB` Raw / `188.4 KiB` Gzip vs `260 KiB` limit).
6. **SYNC-02**: `MAX_SYNC_ATTEMPTS = 5`, startup recovery resets stale `syncing` operations to `pending` with a recovery message, operations at the retry limit are marked `failed` with an explicit message, `queueRetry()` resets `attempts` to `0`, and two regression tests cover recovery/retry and the retry limit.
7. **UX-05 / UI-UX polish at `8ea1ba9`**: ledger-grade navy/ivory/gold console design, Inter tabular figures, shared shell/navigation/auth/onboarding components, dashboard hero, skip links, focus rings and contrast fixes; automated axe coverage green on 17 routes across all three projects. Manual visual/device sign-off remains external.
8. **Brand color settings at `c1757f2`**: all businesses can set primary/accent colors with server-side validation, runtime CSS tokens and a settings-screen live preview; current CI run `46380894935` is green with `10` frontend test files / `63` tests and `132` backend tests / `91%` coverage.

Still open before a full production launch (external/manual, NOT executed; accepted risks for repository closure):

1. **DEP-01**: real production deployment with HTTPS, auth, database health, PWA and offline verification.
2. **DEP-02**: real backup integrity check, staging restore and rollback drill, RPO/RTO approval, offsite copies and encryption verification.
3. **UX-01 / UX-02**: PWA installation and offline behaviour on physical Android Chrome and iPhone Safari.
4. **OPS-01**: real health alerts, log aggregation and retention execution (harnesses only).
5. Manual keyboard/screen-reader/zoom accessibility audit and Lighthouse/production-like profiling.
6. Real billing/payment-provider integration or formal acceptance of its absence.
7. Re-run the independent readiness audit before changing the launch decision.

## P1 — after controlled pilot, before general availability

1. Migrate access tokens from `localStorage` to httpOnly, Secure, SameSite cookies where practical.
2. Expand axe coverage to remaining auth/onboarding/detail/edit/customer-profile routes and complete the manual keyboard/screen-reader/zoom audit.
3. Measure Lighthouse/Core Web Vitals on emulated and real devices, using the large-data seed for list/report and sync throughput.
4. Confirm CI scan artifact and bundle-gate status for the reviewed commit; current run `46380894935` passed for `c1757f2`.
5. Verify Django admin/API docs flag controls and Redis throttle/lockout behaviour in the deployed environment.

## P2 — ongoing hardening

1. Verify maskable PWA icon rendering and add automated service-worker cache-version tests.
2. Add visual regression checks for mobile/desktop breakpoints.
3. Obtain legal sign-off for retention/legal-basis text accompanying the implemented privacy workflows.
4. Add a formal incident runbook with escalation contacts and post-incident review template.
5. Review dependency/static scan outputs after every release and track remediation SLA.
6. Add feature flags and canary deployment for financial changes.
