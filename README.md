# SMARTBIZ by Ben Digital Solutions

Offline-first business cashbook and inventory management PWA.

Track Sales. Control Stock. Know Your Profit.

## Current status

SMARTBIZ implements sales, purchases, inventory, customers, expenses, reports, offline sync, a PWA shell, a ledger-grade responsive UI, per-business brand color settings and production deployment templates.

Latest repository baseline: `c1757f2` (per-business brand color settings), with CI run `46380894935` green across frontend, backend, production and E2E jobs. Final Phase 8 decision: **not ready for release** until external deployment, restore, device, manual accessibility and profiling evidence is recorded or formally accepted. See `docs/PRODUCTION_READINESS_REPORT.md` for evidence and `docs/OUTSTANDING_DEFECTS.md` for open blockers.

## Quick start (native, recommended)

1. Copy `.env.example` to `.env` and set your local PostgreSQL credentials.
2. Terminal 1: `powershell -File scripts\dev.ps1 -Service frontend`.
3. Terminal 2: `powershell -File scripts\dev.ps1 -Service backend`.
4. Verify at `http://localhost:8001/health/` and `http://localhost:5173`.

Docker Compose is optional and not needed for local development on limited hardware. See `docs/DEVELOPMENT_SETUP.md` for details.

## Controlling documents

- `MASTER_PROMPT.md`
- `IMPLEMENTATION_PLAN.md`