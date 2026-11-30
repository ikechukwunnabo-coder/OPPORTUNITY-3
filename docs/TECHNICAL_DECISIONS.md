# Technical Decisions

| Decision | Rationale |
|---|---|
| Vite 6.x | Compatible with Node 20.18.0; Vite 7 engine support was not assumed. |
| React 18 | Stable and widely supported by the selected tooling. |
| Tailwind CSS 3.x | Stable configuration model compatible with the project setup. |
| Ledger-grade navy/ivory/gold design system with Inter tabular figures at `8ea1ba9` | Preserves finance-first hierarchy and accessibility contrast/focus requirements without switching to a generic template palette. |
| Runtime CSS-variable brand tokens with per-business primary/accent colors | Tailwind semantic aliases map to RGB channel variables; a small provider derives accessible foregrounds and accent variants without adding a color library. |
| Vitest 4.1.x | Compatible with Vite 6 and Node 20; replaces versions with known advisories. |
| React Router 7.18.x | Compatible with React 18; replaces versions with known advisories. |
| typescript-eslint pinned to 8.46.4 with a minimatch override | Avoids a transitive engine requirement above Node 20.18 and resolves audit findings. |
| Django 5.2.x | Verified installed version and stable line compatible with the selected DRF version. |
| Local `.venv` | Isolates backend dependencies from the host Python environment. |
| Django REST Framework 3.18.x | Verified installed version. |
| Docker PostgreSQL 16 | Reproducible local database service. |
| Native local development default | Avoids Docker Desktop memory overhead on limited hardware; Docker remains optional. |
| Local backend port 8001 | Port 8000 is not bindable on this Windows host; 8001 is free and configurable via `DJANGO_DEV_PORT`. |
| Docker backend image using Python 3.13 | Optional reproducible alternative for team and production environments. |
| Modular Django applications | Required by the master prompt and supports separation of concerns. |
| No business modules in Phase 1 | Required by Prompt 02. |