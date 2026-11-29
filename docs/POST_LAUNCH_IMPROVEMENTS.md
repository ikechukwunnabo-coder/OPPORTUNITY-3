# Recommended Post-Launch Improvements

Date: 2026-11-29
Commit: `2086ab3`

Items marked **P0** are pre-launch blockers and are not optional post-launch polish. Items marked **P1/P2** are recommended after a controlled pilot or general availability.

## P0 — close before commercial release

1. **DEP-01**: execute and record a real production deployment with HTTPS, auth, database health, PWA and offline verification.
2. **DEP-02**: perform a staging restore and rollback drill, agree RPO/RTO, add offsite backup copies and verify encryption.
3. **SEC-01**: make sale/payment related IDs read-only or server-derived; add cross-business PATCH tests.
4. **FIN-01**: lock the sale row during payment validation and add a database constraint/test preventing `paid_amount > total_amount`.
5. **INV-01**: create starting stock through `InventoryMovement` and add ledger reconciliation tests.
6. **SYNC-01**: send canonical UUIDs/server IDs for offline sale ACKs and surface ACK failures instead of swallowing them.
7. **FIN-02**: automate the exact Prompt 12 business scenario and assert all expected ₦ values, stock, profit and duplicate behaviour.
8. **UX-01 / UX-02**: verify PWA installation and offline behaviour on real Android Chrome and iPhone Safari.
9. **OPS-01**: add health alerts, log aggregation and retention.
10. **SUB-01**: seed subscription plans via migration, enforce entitlements/expiry and implement billing or explicitly declare a free/pilot tier.
11. **LEGAL-01**: publish privacy policy and terms, capture consent, and implement data export/deletion workflows.

## P1 — after controlled pilot, before general availability

1. Enforce roles (`viewer`, `staff`, `admin`) on all financial mutations and exports.
2. Call Django password validators in registration and password reset; make email verification functional or remove the claim.
3. Clear IndexedDB on logout/token expiry and invalidate server tokens reliably.
4. Replace LocMemCache throttles with shared Redis and add per-account lockout.
5. Add CSP and migrate access tokens to httpOnly, Secure, SameSite cookies.
6. Escape CSV formula-leading values and normalize business-ID parsing.
7. Restrict Django admin and API docs in production; add auth-failure audit events.
8. Include expenses in audit/recent activity and add local offline stock decrement with conflict handling.
9. Reset stale `syncing` operations on startup with bounded retries.
10. Add Lighthouse/Core Web Vitals, large-dataset and production-like performance profiling; add a bundle-size budget.

## P2 — ongoing hardening

1. Hash password-reset tokens at rest and remove tokens from URL query strings.
2. Add dedicated maskable PWA icon assets and automated service-worker cache-version tests.
3. Expand axe coverage to auth, onboarding, detail/edit and customer-profile routes; complete manual keyboard/screen-reader/zoom audit.
4. Add visual regression checks for mobile/desktop breakpoints.
5. Redact nested request data recursively and avoid logging full bodies.
6. Document retention/legal basis and implement data subject request workflows.
7. Add a formal incident runbook with escalation contacts and post-incident review template.
8. Review dependency/static scan outputs after every release and track remediation SLA.
9. Add feature flags and canary deployment for financial changes.
10. Re-run the independent readiness audit after P0 closure before changing the launch decision.
