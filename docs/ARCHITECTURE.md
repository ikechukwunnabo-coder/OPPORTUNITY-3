# Architecture

Target architecture: modular monolith with offline-first PWA capabilities.

- Frontend: React, TypeScript, Vite, Tailwind CSS; shared ledger-grade design tokens, shell/navigation primitives, reusable UI components and a runtime brand theme provider.
- Backend: Python, Django, Django REST Framework, PostgreSQL; `BusinessSettings` stores validated per-business primary and accent colors.
- Offline: IndexedDB, Dexie.js, service worker, idempotent operation queue.
- Infrastructure: Docker, Docker Compose, Nginx, Gunicorn, Redis or Celery where justified.

Phase 1 architecture foundations:

- UUID-based record strategy.
- Idempotency keys for offline operations.
- Synchronisation operation model.
- Local-first data ownership rules.
- Explicit conflict-resolution principles.

No business modules are implemented in Phase 1.