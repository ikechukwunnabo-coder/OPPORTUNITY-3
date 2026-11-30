# Performance Report

Date: 2026-11-29
Original audit commit: `2086ab3`
Updated evidence commit: `c1757f2`
Current state: per-business brand color settings (2026-11-30) on top of UI/UX polish and Phase 8 closure; CI run `46380894935` passed all four jobs for `c1757f2`.

## Verified evidence

- `frontend/e2e/performance.spec.ts` asserts the `/app/dashboard` route against local preview:
  - total elapsed time `< 5000` ms;
  - DOM content loaded `< 3000` ms;
  - load event `< 5000` ms.
- The assertion passed in current CI E2E at `c1757f2` (`124` passed, `8` skipped, 3.0m test time / 4m28s job) and in the Phase 8 closure local run (`124` passed, `8` skipped, 10.0m). It also passed in historical local/CI runs with `100` passed / `2` skipped and CI runs `46266692336`, `46273766733` and `46316946026`, which are valid only for their commits.
- Frontend build passed after brand color settings with non-fatal zod Rollup comment warnings and a Vite chunk >500 kB warning.
- `npm run check:bundle` passed in CI at `c1757f2`; local observation was `3` files, Raw `651.6 KiB`, Gzip `190.7 KiB` vs `260 KiB` limit. Prior UI/UX polish observation was `642.0 KiB` Raw / `188.4 KiB` Gzip.
- UI/UX polish added Inter via `@fontsource/inter@^5.3.0`, design tokens and shared components; brand color settings added runtime CSS variables and a small theme provider. The bundle gate still passes, but no new timing measurement was captured.
- `backend/apps/common/management/commands/seed_performance_data.py` provides a local-only large-data dataset (2000 products, 500 customers, 1000 sales, 300 expenses by default). Generating it is not a profiling run.

No actual timing numbers were recorded in the test output, so this report records threshold compliance and bundle sizes only and does not invent measurements.

## Not verified

| Gap | Evidence / reason | Severity |
|---|---|---|
| No Lighthouse or Core Web Vitals measurement | No LCP, INP or CLS values are captured by `frontend/e2e/performance.spec.ts`. | Medium |
| No throttled network/CPU testing | The performance spec uses default local preview conditions. | Medium |
| No large-dataset profiling run | A seed command exists, but no recorded measurement of thousands of products/sales or sync throughput exists. | Medium |
| No production-like profiling | Production deployment was NOT executed; see `docs/PRODUCTION_DEPLOYMENT.md:120`. | High |
| Bundle gate CI status | `npm run check:bundle` passed locally and in CI run `46380894935` for `c1757f2`; runtime target-environment performance remains external. | Low |
| Service-worker update test | `frontend/public/sw.js` now uses `smartbiz-shell-v2`/`smartbiz-runtime-v2`; no automated cache-update test is recorded. | Low |

## Interpretation

The application meets a basic local performance budget and the new bundle-size gate under local conditions. This is not sufficient to claim production performance. Lighthouse, throttled, real-device, large-dataset and production-like profiling remain NOT executed and are accepted risks for repository closure, not evidence.

## Required before full production launch

1. Add Lighthouse/CI or equivalent measurement for dashboard, sales, inventory and reports routes.
2. Capture LCP, INP and CLS on emulated mobile and at least one real device.
3. Use the large-data seed command to measure list/report rendering and sync throughput.
4. Confirm the bundle-size gate status in CI for the reviewed commit; run `46380894935` passed for `c1757f2`. Consider manual chunking for the >500 kB warning.
5. Re-run performance checks after production deployment and record actual values.
