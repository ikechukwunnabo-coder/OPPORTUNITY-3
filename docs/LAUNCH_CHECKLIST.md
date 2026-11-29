# Launch Checklist

Date: 2026-11-29
Original audit commit: `2086ab3`
Updated evidence commit: `73819fa`
Source: `MASTER_PROMPT.md:1241-1279`
Status: **Not ready for release**

Legend: Pass = verified in current evidence; Partial = some evidence but open defect/gap; Fail/Pending = not satisfied.

## Application

| Item | Status | Evidence / gap |
|---|---|---|
| All core modules work correctly | Pass | Core journeys pass automated E2E; exact Prompt 12 scenario is automated in `backend/apps/reports/test_prompt12_scenario.py`. |
| All forms have proper validation | Partial | API password validators are configured but not applied (`SEC-03`). |
| All buttons perform intended actions | Pass | Frontend tests/E2E cover key actions; onboarding skip is documented. |
| Mobile and desktop interfaces tested | Partial | Pixel 7/iPhone 13 emulation passed; physical devices outstanding (`UX-02`). |
| Error and loading states implemented | Pass | UI states exist and are exercised across journeys. |

## Offline functionality

| Item | Status | Evidence / gap |
|---|---|---|
| PWA installation verified | Fail/Pending | `UX-01`: installability and home-screen launch untested. |
| Offline sales tested | Partial | Component/E2E offline tests exist; exact reconnect journey untested. |
| Offline expenses tested | Partial | Expense creation exists; offline expense journey is not separately evidenced. |
| Transactions survive browser restart | Pass | `frontend/e2e/refresh-offline.spec.ts:5-14`; `docs/TESTING.md:24`. |
| Synchronisation and duplicate prevention tested | Pass | Unit/E2E tests pass; canonical UUID ACKs, rejected-ACK conflicts and prefixed-ID normalization are covered (`SYNC-01` fixed). |
| Stock conflicts handled safely | Partial | Conflict retention tested; local stock is not decremented offline (`INV-02`). |

## Security

| Item | Status | Evidence / gap |
|---|---|---|
| Authentication and authorisation tested | Partial | Token/reset tests pass; roles unenforced and password policy not applied (`SEC-02`, `SEC-03`). |
| Business data isolation verified | Pass | Cross-business GET tests pass; sale/payment FK PATCH reassignment is blocked and regression-tested (`SEC-01` fixed). |
| HTTPS enabled | Pending | Configured in Nginx template; no real VPS verification (`DEP-01`). |
| Secrets protected | Pass | `.gitignore`, example env files, CI validation. |
| Security vulnerabilities reviewed | Partial | `docs/FINAL_SECURITY_AUDIT.md` completed with open findings. |
| Privacy policy and terms published | Fail/Pending | `LEGAL-01`. |

## Infrastructure

| Item | Status | Evidence / gap |
|---|---|---|
| Production domain configured | Pending | DNS on target VPS is outside workspace. |
| Database backups enabled | Partial | Scripts and docs exist; scheduler execution not verified (`DEP-02`). |
| Restore procedure tested | Fail/Pending | No restore drill recorded (`docs/DISASTER_RECOVERY.md:97`). |
| Monitoring configured | Fail/Pending | Health/logs exist; no alerts/aggregation (`OPS-01`). |
| Error logging configured | Pass | JSON console logging in settings/formatter. |
| Deployment rollback documented | Partial | Documented, but rollback drill untested (`MASTER_PROMPT.md:1272`). |

## Commercial launch

| Item | Status | Evidence / gap |
|---|---|---|
| Five pilot businesses onboarded | Pending | No pilot evidence. |
| Customer feedback collected | Pending | No feedback evidence. |
| Pricing tested | Pending | No pricing validation; subscription enforcement incomplete (`SUB-01`). |
| Support process established | Pending | No support/SLA documentation. |
| Product documentation completed | Pass | Core docs plus Phase 8 audit package are present. |

## Final launch decision

**Not ready for release.** P0 application blockers `SEC-01`, `INV-01`, `FIN-01`, `SYNC-01` and `FIN-02` are closed in `73819fa`, but Critical deployment/restore gates and High PWA, monitoring, subscription and legal gates remain open. A controlled pilot should not accept real customer financial data until `DEP-01`, `DEP-02`, `UX-01`, `UX-02`, `OPS-01`, `SUB-01` and `LEGAL-01` are closed or formally accepted.
