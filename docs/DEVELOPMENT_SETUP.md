# Development Setup

## Prerequisites (native, recommended)

- Node.js 20 or compatible
- Python 3.13, or the verified host Python with the pinned dependencies
- PostgreSQL 16 or a compatible local installation

Docker and Docker Compose are optional. The native path is recommended on hardware with limited memory.

## Native setup

1. Copy `.env.example` to `.env` and set your local PostgreSQL credentials.
2. Create the database and user in PostgreSQL using the same values as `.env`. Example SQL, replacing the placeholders:

   ```sql
   CREATE ROLE smartbiz LOGIN PASSWORD '<your-password>';
   CREATE DATABASE smartbiz OWNER smartbiz;
   ```

3. Install frontend dependencies: `cd frontend && npm install`.
4. Create a virtual environment in the repository root: `python -m venv .venv`.
5. Install backend dependencies: `.venv\Scripts\python.exe -m pip install -r backend/requirements.txt`.
6. In one terminal, start the frontend: `powershell -File scripts\dev.ps1 -Service frontend`.
7. In another terminal, start the backend: `powershell -File scripts\dev.ps1 -Service backend`.

The scripts load `.env` automatically. The backend script applies migrations before starting the server.

## Verification

- Health endpoint: `http://localhost:8001/health/`
- Frontend: `http://localhost:5173`
- Full checks: `powershell -File scripts\verify.ps1`

## Optional Docker setup

If Docker is available and you prefer containers:

1. Copy `.env.example` to `.env` and set values.
2. Run `docker compose up -d`.

Docker is not required for Phase 1 development, tests or verification.
