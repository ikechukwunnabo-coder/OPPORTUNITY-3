# Architecture

Target architecture: modular monolith with offline-first PWA capabilities.

- Frontend: React, TypeScript, Vite, Tailwind CSS; shared ledger-grade design tokens, shell/navigation primitives and reusable UI components added at `8ea1ba9`.
- Backend: Python, Django, Django REST Framework, PostgreSQL.
- Offline: IndexedDB, Dexie.js, service worker, idempotent operation queue.
- Infrastructure: Docker, Docker Compose, Nginx, Gunicorn, Redis or Celery where justified.

Phase 1 architecture foundations:

- UUID-based record strategy.
- Idempotency keys for offline operations.
- Synchronisation operation model.
- Local-first data ownership rules.
- Explicit conflict-resolution principles.

No business modules are implemented in Phase 1.