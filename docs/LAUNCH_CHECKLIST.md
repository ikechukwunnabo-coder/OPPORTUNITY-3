# Launch Checklist

Date: 2026-11-29
Original audit commit: `2086ab3`
Updated evidence commit: `c1757f2`
Current state: per-business brand color settings (2026-11-30) on top of UI/UX polish and Phase 8 closure; CI run `46380894935` passed all four jobs for `c1757f2`.
Source: `MASTER_PROMPT.md:1241-1279`
Status: **Conditional — application-code Phase 8 gaps and UI/UX polish closed and locally/CI verified; full production launch gated on external evidence unless formally accepted**

Legend: Pass = verified locally or in current CI; Partial = repository implementation with external verification outstanding; Fail/Pending = not executed or not satisfied. Historical CI runs are valid only for their commits; the current commit-scoped CI run is `46380894935`.

## Application

| Item | Status | Evidence / gap |
|---|---|---|
| All core modules work correctly | Pass (local/CI) | Core journeys pass E2E (`124` passed / `8` skipped in current CI at `c1757f2`); exact Prompt 12 scenario is automated in `backend/apps/reports/test_prompt12_scenario.py`. |
| All forms have proper validation | Pass (local) | Password validators are enforced in registration/reset (`SEC-03` closed); malformed business IDs validated (`SEC-10` closed). |
| All buttons perform intended actions | Pass (local) | Frontend `9` files / `59` tests and E2E cover key actions; skips are documented in `docs/FINAL_TEST_RESULTS.md`. |
| Mobile and desktop interfaces tested | Partial | Ledger-grade shell/navigation redesign, Pixel 7/iPhone 13 emulation and E2E axe matrix passed; physical devices NOT executed (`UX-02`). |
| Visual design and accessibility baseline | Pass (local/CI) | Navy/ivory/gold console design, Inter tabular figures, shared shell/navigation/auth/onboarding components, skip links, focus rings and contrast fixes at `8ea1ba9`; axe green on 17 routes × 3 projects. Manual keyboard/screen-reader/zoom audit remains external (`UX-03`). |
| Error and loading states implemented | Pass (local) | UI states exist and are exercised across journeys, including offline stock conflicts. |

## Offline functionality

| Item | Status | Evidence / gap |
|---|---|---|
| PWA installation verified | Pending (external) | Manifest, sw v2, offline page and icons implemented; real-device install/home-screen launch NOT executed (`UX-01`). |
| Offline sales tested | Partial | Offline unit/E2E tests pass, including reconnect journeys; physical-device test NOT executed. |
| Offline expenses tested | Partial | Offline expense queue implemented and locally tested; physical-device test NOT executed. |
| Transactions survive browser restart | Pass (local) | `frontend/e2e/refresh-offline.spec.ts`; offline store tests. |
| Synchronisation and duplicate prevention tested | Pass (local) | Unit/E2E tests pass; canonical UUID ACKs, rejected-ACK conflicts and prefixed-ID normalization are covered (`SYNC-01` fixed). `SYNC-02` startup recovery, bounded retries and retry-limit failure are closed and locally verified. |
| Stock conflicts handled safely | Pass (local) | Snapshot version/freshness, local shadow stock, oversell guard and stale-sale conflict UI implemented (`INV-02`); real-device verification NOT executed. |

## Security

| Item | Status | Evidence / gap |
|---|---|---|
| Authentication and authorisation tested | Pass (local) | Token/reset tests pass; roles enforced (`SEC-02`), password validators applied (`SEC-03`), verification email and hashed reset tokens implemented (`SEC-04`, `SEC-08`). |
| Business data isolation verified | Pass (local) | Cross-business GET tests pass; sale/payment FK PATCH reassignment blocked (`SEC-01`); business-ID validation and CSP/Redis/log hardening implemented. |
| HTTPS enabled | Pending (external) | Configured in Nginx template; no real VPS verification (`DEP-01`). |
| Secrets protected | Pass | `.gitignore`, example env files, CI validation. |
| Security vulnerabilities reviewed | Pass (local) | `docs/FINAL_SECURITY_AUDIT.md` plus Phase 8 closure: SEC-02–SEC-13 closed locally; runtime VPS behaviour not executed. |
| Privacy policy and terms published | Partial | Terms/Privacy pages, consent timestamps and export/anonymise endpoints implemented (`LEGAL-01`); publication on target environment NOT executed. |

## Infrastructure

| Item | Status | Evidence / gap |
|---|---|---|
| Production domain/DNS/TLS/firewall configured | Pending (external) | DNS, certificates and firewall rules on target VPS are outside workspace (`DEP-01`). |
| Database backups enabled | Partial | Backup script with checksum/manifest and retention exists; scheduler execution and a real backup NOT verified (`DEP-02`). |
| Restore procedure tested | Pending (external) | Restore preflight/dry-run harness exists; no real restore drill recorded (`docs/BACKUP_RECOVERY_VERIFICATION.md`). |
| Monitoring configured | Partial | Compose log rotation plus alert/smoke scripts exist; real alerting/aggregation/retention NOT executed (`OPS-01`). |
| Error logging configured | Pass (local) | JSON console logging, recursive redaction, auth-failure events and trusted-proxy IP handling. |
| Deployment rollback documented | Partial | Documented; rollback drill NOT executed (`MASTER_PROMPT.md:1272`). |

## Commercial launch

| Item | Status | Evidence / gap |
|---|---|---|
| Five pilot businesses onboarded | Pending | No pilot evidence. |
| Customer feedback collected | Pending | No feedback evidence. |
| Pricing tested | Pending | Seeded plans, status endpoint, server-side entitlements and minimal plan UI implemented locally; real billing/payment-provider integration NOT implemented (accepted scope limitation). |
| Support process established | Pending | No support/SLA documentation. |
| Product documentation completed | Pass | Core docs plus Phase 8 audit/closure package are present and reconciled. |

## Final launch decision

**Conditional: application-code Phase 8 gaps, UI/UX polish and per-business brand color settings are closed and locally/CI verified; full production launch remains gated on externally executed deployment/restore/device evidence unless formally accepted.** P0 application blockers `SEC-01`, `INV-01`, `FIN-01`, `SYNC-01` and `FIN-02` were closed in `73819fa`; `SEC-02`–`SEC-13`, `INV-02`, `SYNC-02`, `SYNC-03`, `SUB-01`, `SUB-02` and `LEGAL-01` are closed with local evidence. UI/UX polish at `8ea1ba9` added the ledger-grade design system and accessibility improvements; brand color settings at `c1757f2` added validated per-business primary/accent colors for all businesses. Current CI run `46380894935` passed all four jobs with `10` frontend test files / `63` tests, `132` backend tests / `91%` coverage and `124` E2E passed / `8` skipped. A controlled pilot should not accept real customer financial data until `DEP-01`, `DEP-02`, `UX-01`, `UX-02`, `OPS-01`, real-device/manual accessibility/profiling and billing gaps are executed or formally accepted.
