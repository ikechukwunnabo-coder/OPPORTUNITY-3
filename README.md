# SMARTBIZ by Ben Digital Solutions

Offline-first business cashbook and inventory management PWA.

Track Sales. Control Stock. Know Your Profit.

## Phase 1 status

This repository currently contains the foundation only: monorepo structure, frontend and backend tooling, local infrastructure, documentation, CI skeleton and verification scripts. Business modules are intentionally not implemented yet.

## Quick start (native, recommended)

1. Copy `.env.example` to `.env` and set your local PostgreSQL credentials.
2. Terminal 1: `powershell -File scripts\dev.ps1 -Service frontend`.
3. Terminal 2: `powershell -File scripts\dev.ps1 -Service backend`.
4. Verify at `http://localhost:8001/health/` and `http://localhost:5173`.

Docker Compose is optional and not needed for local development on limited hardware. See `docs/DEVELOPMENT_SETUP.md` for details.

## Controlling documents

- `MASTER_PROMPT.md`
- `IMPLEMENTATION_PLAN.md`