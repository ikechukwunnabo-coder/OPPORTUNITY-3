# Performance Report

Date: 2026-11-29
Original audit commit: `2086ab3`
Updated evidence commit: `8ea1ba9`
Current state: UI/UX polish (2026-11-29) on top of Phase 8 closure; CI run `46316946026` passed all four jobs for `8ea1ba9`.

## Verified evidence

- `frontend/e2e/performance.spec.ts` asserts the `/app/dashboard` route against local preview:
  - total elapsed time `< 5000` ms;
  - DOM content loaded `< 3000` ms;
  - load event `< 5000` ms.
- The assertion passed in current CI E2E at `8ea1ba9` (`124` passed, `8` skipped, 4m47s) and in the Phase 8 closure local run (`124` passed, `8` skipped, 10.0m). It also passed in historical local/CI runs with `100` passed / `2` skipped and CI runs `46266692336` / `46273766733`, which are valid only for their commits.
- Frontend build passed after UI polish with non-fatal zod Rollup comment warnings and a Vite chunk >500 kB warning.
- `npm run check:bundle` passed in CI at `8ea1ba9`; post-redesign local observation was `3` files, Raw `642.0 KiB`, Gzip `188.4 KiB` vs `260 KiB` limit. Phase 8 closure baseline was `625.8 KiB` Raw / `185.0 KiB` Gzip.
- UI/UX polish added Inter via `@fontsource/inter@^5.3.0`, design tokens and shared components; the bundle gate still passes, but no new timing measurement was captured.
- `backend/apps/common/management/commands/seed_performance_data.py` provides a local-only large-data dataset (2000 products, 500 customers, 1000 sales, 300 expenses by default). Generating it is not a profiling run.

No actual timing numbers were recorded in the test output, so this report records threshold compliance and bundle sizes only and does not invent measurements.

## Not verified

| Gap | Evidence / reason | Severity |
|---|---|---|
| No Lighthouse or Core Web Vitals measurement | No LCP, INP or CLS values are captured by `frontend/e2e/performance.spec.ts`. | Medium |
| No throttled network/CPU testing | The performance spec uses default local preview conditions. | Medium |
| No large-dataset profiling run | A seed command exists, but no recorded measurement of thousands of products/sales or sync throughput exists. | Medium |
| No production-like profiling | Production deployment was NOT executed; see `docs/PRODUCTION_DEPLOYMENT.md:120`. | High |
| Bundle gate CI status | `npm run check:bundle` passed locally and in CI run `46316946026` for `8ea1ba9`; runtime target-environment performance remains external. | Low |
| Service-worker update test | `frontend/public/sw.js` now uses `smartbiz-shell-v2`/`smartbiz-runtime-v2`; no automated cache-update test is recorded. | Low |

## Interpretation

The application meets a basic local performance budget and the new bundle-size gate under local conditions. This is not sufficient to claim production performance. Lighthouse, throttled, real-device, large-dataset and production-like profiling remain NOT executed and are accepted risks for repository closure, not evidence.

## Required before full production launch

1. Add Lighthouse/CI or equivalent measurement for dashboard, sales, inventory and reports routes.
2. Capture LCP, INP and CLS on emulated mobile and at least one real device.
3. Use the large-data seed command to measure list/report rendering and sync throughput.
4. Confirm the bundle-size gate status in CI for the reviewed commit; run `46316946026` passed for `8ea1ba9`. Consider manual chunking for the >500 kB warning.
5. Re-run performance checks after production deployment and record actual values.
