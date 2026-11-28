# Environment Variables

| Variable | Purpose |
|---|---|
| DJANGO_SECRET_KEY | Django secret key. Never commit a real value. |
| DJANGO_DEBUG | Enables Django debug mode. Must be false in production. |
| DJANGO_ALLOWED_HOSTS | Comma-separated list of allowed hosts. |
| DJANGO_DEV_PORT | Local backend development port. Defaults to 8001 when absent. |
| DB_NAME | PostgreSQL database name. |
| DB_USER | PostgreSQL user. |
| DB_PASSWORD | PostgreSQL password. Never commit a real value. |
| DB_HOST | PostgreSQL host. |
| DB_PORT | PostgreSQL port. |
| CORS_ALLOWED_ORIGINS | Comma-separated list of allowed frontend origins. |