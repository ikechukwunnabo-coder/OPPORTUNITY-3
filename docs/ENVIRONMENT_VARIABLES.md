# Environment Variables

| Variable | Purpose |
|---|---|
| DJANGO_SECRET_KEY | Django secret key. Never commit a real value. |
| DJANGO_ENV | Set to `production` on the VPS. Forces production security settings. |
| DJANGO_DEBUG | Enables Django debug mode locally; production forces false. |
| DJANGO_LOG_LEVEL | Django console log level. Defaults to `INFO`. |
| DJANGO_ALLOWED_HOSTS | Comma-separated list of allowed hosts. |
| DJANGO_DEV_PORT | Local backend development port. Defaults to 8001 when absent. |
| DB_NAME | PostgreSQL database name. |
| DB_USER | PostgreSQL user. |
| DB_PASSWORD | PostgreSQL password. Never commit a real value. |
| DB_HOST | PostgreSQL host. Use `db` in Compose. |
| DB_PORT | PostgreSQL port. |
| CORS_ALLOWED_ORIGINS | Comma-separated list of allowed frontend origins. |
| PASSWORD_RESET_URL_TEMPLATE | Public reset URL containing `{token}`. |
| AUTH_TOKEN_TTL_SECONDS | Access token lifetime. Defaults to `86400`. |
| PASSWORD_RESET_TIMEOUT_SECONDS | Password reset link lifetime. Defaults to `3600`. |
| SECURE_HSTS_SECONDS | HSTS max-age for production and Nginx. Defaults to `31536000`. |
| DJANGO_EMAIL_BACKEND | Django email backend. Use SMTP in production. |
| DJANGO_EMAIL_HOST | SMTP host. |
| DJANGO_EMAIL_PORT | SMTP port. Defaults to `587`. |
| DJANGO_EMAIL_HOST_USER | SMTP username. Never commit a real value. |
| DJANGO_EMAIL_HOST_PASSWORD | SMTP password. Never commit a real value. |
| DJANGO_EMAIL_USE_TLS | Enables SMTP TLS. Defaults to `True`. |
| DEFAULT_FROM_EMAIL | Default sender address. |
| SERVER_NAME | Public hostname used by Nginx TLS virtual host and HTTPS checks. |
| TLS_CERT_DIR | Host directory containing TLS certificate files. |
| TLS_CERT_FILE | TLS full-chain filename inside `TLS_CERT_DIR`. |
| TLS_KEY_FILE | TLS private-key filename inside `TLS_CERT_DIR`. |
| CLIENT_MAX_BODY_SIZE | Nginx request body limit. Defaults to `10m`. |
| STATIC_ROOT | Django collectstatic destination. Set to `/app/staticfiles` in Compose. |
| MEDIA_ROOT | Uploaded media destination. Set to `/app/media` in Compose. |
| RUN_MIGRATIONS | Lets the backend entrypoint run `migrate --noinput`. Defaults to `true`. |
| RUN_COLLECTSTATIC | Lets the backend entrypoint run `collectstatic --noinput`. Defaults to `true`. |
| GUNICORN_WORKERS | Gunicorn worker count. Defaults to `3`. |
| GUNICORN_TIMEOUT | Gunicorn timeout in seconds. Defaults to `120`. |
| GUNICORN_LOG_LEVEL | Gunicorn log level. Defaults to `info`. |
| BACKUP_DIR | Destination directory for `scripts/backup.sh`. |
| BACKUP_RETENTION_DAYS | Backup retention window. Defaults to `14`. |
