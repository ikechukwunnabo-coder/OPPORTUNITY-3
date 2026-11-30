# External Launch Gates Runbook

Date: 2026-11-29
Application baseline: record the reviewed commit in Gate 0 before execution. Latest repository baseline available for review: `c1757f2` (per-business brand color settings on top of UI/UX polish and Phase 8 closure).
CI baseline: Gate 0 must record the passing CI run for that commit before deployment. Latest passing repository CI run: `46380894935` for `c1757f2`.
Status: **NO-GO for full production launch until the gates below are executed with evidence or formally accepted in writing by the business owner.**

This runbook closes the external parts of `DEP-01`, `DEP-02`, `UX-01`, `UX-02`, `UX-03`, `UX-04`, `OPS-01`, `SUB-01`, `LEGAL-01` and the commercial launch checklist. Repository-fixable Phase 8 work, the `8ea1ba9` UI/UX polish and the `c1757f2` brand color settings are closed and locally/CI verified; this document does not claim that a real deployment, restore, device test, manual accessibility audit, profiling run or billing integration has happened.

## Decision rules

- `PASS` requires dated evidence: command output, screenshot, recording, log excerpt, signed checklist or ticket link.
- `NOT EXECUTED` remains a launch blocker unless the business owner records `ACCEPTED RISK` with scope, expiry and named owner.
- Do not mark a gate `PASS` from CI output alone. CI validates code and configuration, not the target environment.
- Do not use real customer financial data in a controlled pilot until `DEP-01`, `DEP-02`, `UX-01`, `UX-02`, `OPS-01` and manual accessibility/profiling gates are passed or formally accepted.
- Never commit `.env.production`, TLS private keys, backup archives, tokens or webhook URLs.
- Never run a restore against production without a verified backup, a maintenance window and explicit approval. Prefer staging for the restore drill.

## Evidence index

Record each artifact with the gate ID and date, for example `DEP-01/2026-11-30-deploy.log`, `DEP-02/2026-11-30-restore-drill.md`, `UX-02/2026-12-01-device-checks.pdf`. Each gate section below lists the required evidence.

---

## Gate 0 — Repository baseline

Owner: maintainer
Environment: developer workstation or CI
Source docs: `docs/PRODUCTION_READINESS_REPORT.md`, `docs/FINAL_TEST_RESULTS.md`, `.github/workflows/ci.yml`

### Steps

1. Confirm the reviewed application commit and CI run for that commit.

```bash
git rev-parse HEAD
git status --short --branch
```

2. Confirm CI for the final commit passed all four jobs: `frontend`, `backend`, `production`, `e2e`.

3. If application code changes after the reviewed baseline, re-run the relevant local/CI gates before deployment.

### Required evidence

- Commit hash.
- CI run URL or run ID and job results.
- Clean working tree or list of intentional uncommitted files.

### Pass criteria

- Reviewed commit is deployed.
- CI is green for that commit.
- No unreviewed application changes are included.

---

## Gate 1 — VPS, DNS, TLS, firewall and secrets

Owner: infrastructure operator
Environment: target VPS and DNS provider
Source docs: `docs/PRODUCTION_DEPLOYMENT.md`, `docs/ENVIRONMENT_VARIABLES.md`

### Prerequisites

- Ubuntu LTS VPS with Docker Engine and Docker Compose plugin.
- DNS A/AAAA record for the production hostname pointing to the VPS.
- Firewall allows SSH, HTTP and HTTPS only.
- PostgreSQL port `5432`, Redis port `6379` and backend port `8000` are not exposed publicly.
- TLS full chain and private key are available at the configured paths, by default `infrastructure/tls/fullchain.pem` and `infrastructure/tls/privkey.pem`.
- SMTP credentials are available for verification and password-reset email.

### Steps

1. Generate and place secrets on the VPS only.

```bash
cp .env.production.example .env.production
openssl rand -base64 48
```

Edit `.env.production` and replace every placeholder. At minimum set `SERVER_NAME`, `DJANGO_SECRET_KEY`, `DB_PASSWORD`, `DJANGO_ALLOWED_HOSTS`, `CORS_ALLOWED_ORIGINS`, `PASSWORD_RESET_URL_TEMPLATE`, TLS paths and SMTP credentials.

2. Configure the firewall.

```bash
sudo ufw allow OpenSSH
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
sudo ufw status
```

3. Confirm DNS resolution for `<production-domain>` with the DNS provider or a resolver.

4. Confirm only expected ports are reachable from an external machine. Evidence may be a port scan or provider firewall screenshot. Explicitly confirm `5432`, `6379` and `8000` are closed publicly.

5. Validate the Compose configuration.

```bash
docker compose --env-file .env.production -f docker-compose.production.yml config --quiet
```

6. Confirm no real secret, TLS private key, archive or token is tracked by Git.

```bash
git status --short --branch
git ls-files | grep -E '\.env\.production$|fullchain\.pem$|privkey\.pem$|\.dump\.gz$|\.sha256$|\.manifest\.json$' || true
```

### Required evidence

- DNS records and resolution output.
- Firewall status and external port check.
- Compose config validation output.
- Secret storage location and confirmation that real values are outside Git.
- TLS certificate issuer, validity dates and hostname coverage.

### Pass criteria

- Production hostname resolves to the VPS.
- Only SSH/HTTP/HTTPS are publicly reachable.
- Database, Redis and backend ports are closed publicly.
- `.env.production` contains no placeholders and is not tracked.
- TLS certificate is valid for the production hostname.

---

## Gate 2 — Production deployment

Owner: infrastructure operator
Environment: target VPS
Source docs: `docs/PRODUCTION_DEPLOYMENT.md`, `scripts/deploy.sh`, `docs/DEPLOYMENT_CHECKLIST.md`

`scripts/deploy.sh` validates Compose config, creates a database backup, builds images, starts the stack, waits for internal health and checks public HTTPS health when `SERVER_NAME` is configured.

### Steps

1. Confirm the reviewed commit is checked out.

```bash
git rev-parse HEAD
git status --short --branch
```

2. Run deployment.

```bash
bash scripts/deploy.sh
```

3. Capture stack state and recent logs.

```bash
docker compose --env-file .env.production -f docker-compose.production.yml ps
docker compose --env-file .env.production -f docker-compose.production.yml logs --tail=200
```

4. Inspect container log rotation configuration from the Compose file and confirm logs are not growing unbounded.

### Required evidence

- Deployment log with timestamps and commit hash.
- `docker compose ps` output.
- Log excerpts showing successful migrations/static collection and healthy services.
- Confirmation that a pre-deployment backup was created.

### Pass criteria

- Deploy script exits `0`.
- Frontend, backend and database containers are running.
- Health waits pass.
- A timestamped backup exists in `BACKUP_DIR`.

---

## Gate 3 — Public HTTPS, smoke and monitoring

Owner: infrastructure operator / QA
Environment: target VPS and public network
Source docs: `docs/PRODUCTION_DEPLOYMENT.md`, `scripts/smoke.sh`, `scripts/health-alert.sh`, `scripts/alert-webhook.sh`

### Steps

1. Verify public endpoints.

```bash
curl -I https://<production-domain>/
curl -fsS https://<production-domain>/health/
```

2. Run the smoke checks. Use `SMOKE_TOKEN_FILE` rather than putting a token directly in the shell history.

```bash
SMOKE_FRONTEND_URL=https://<production-domain> \
SMOKE_BACKEND_URL=https://<production-domain> \
bash scripts/smoke.sh
```

3. Run the health alert dry run first, then a real check with the configured webhook file.

```bash
bash scripts/health-alert.sh --dry-run

HEALTH_BACKEND_URL=https://<production-domain>/health/ \
HEALTH_FRONTEND_URL=https://<production-domain>/healthz \
bash scripts/health-alert.sh
```

4. Test alert delivery through the configured HTTPS webhook.

```bash
bash scripts/alert-webhook.sh --dry-run --severity test --source launch-gate --message 'Launch gate test alert'
bash scripts/alert-webhook.sh --severity test --source launch-gate --message 'Launch gate test alert'
```

5. Verify admin and API docs exposure. Nginx returns `404` for `/admin/` and `/static/admin/` in production. Django API docs routes are disabled unless `DJANGO_ENABLE_API_DOCS` is explicitly enabled; if enabled, access must be authenticated/authorised. Record the observed status codes and expected behaviour.

6. Verify JSON logs, retention/shipping and aggregation. Confirm where logs are stored and how long they are retained.

### Required evidence

- `curl` output showing HTTP `200`, `status: ok` and `database: ok`.
- Smoke output with all checks passing.
- Health alert and webhook delivery output.
- Admin/docs exposure check.
- Log retention/aggregation evidence.

### Pass criteria

- Public frontend and health endpoints pass.
- Smoke checks pass.
- An alert is delivered when triggered.
- Admin/docs are not unintentionally public.
- Logs are retained and reviewable.

---

## Gate 4 — Authentication, SMTP, subscription and legal publication

Owner: QA / business owner
Environment: production or controlled pilot environment
Source docs: `docs/LAUNCH_CHECKLIST.md`, `docs/FINAL_SECURITY_AUDIT.md`, `docs/OUTSTANDING_DEFECTS.md`

### Steps

1. Register or invite a test user and confirm role enforcement for viewer, cashier, accountant, manager, admin and owner actions where those roles are used.

2. Test login, token-issued API requests, logout, token expiry and 401 handling.

3. Test weak-password rejection.

4. Trigger account verification email and password reset email. Confirm real SMTP delivery, single-use verification and hashed reset token handling. Confirm reset token is delivered in the URL fragment, not the query string.

5. Test throttles/lockout with multiple failed login and reset attempts. Confirm responses are consistent across multiple Gunicorn workers.

6. Confirm business isolation with two businesses and users who should not see each other's records.

7. Confirm subscription status endpoint, trial expiry, entitlement enforcement and the minimal plan UI. Decide and record whether billing/payment-provider integration is required or formally accepted as absent.

8. Publish and review Terms and Privacy pages. Confirm consent timestamps are stored and privacy export/anonymise workflows are reachable from settings. Obtain legal sign-off on retention and legal-basis text.

### Required evidence

- Test account names or IDs, without passwords/tokens.
- Email delivery screenshots or message IDs.
- Role/isolation test results.
- Throttle/lockout output.
- Subscription/trial evidence and billing decision.
- Published legal pages and legal sign-off.

### Pass criteria

- Authentication and SMTP flows work in the target environment.
- Role and isolation checks pass.
- Subscription behaviour is verified or accepted.
- Legal pages and privacy workflows are published and signed off.

---

## Gate 5 — Backup, restore drill and rollback

Owner: infrastructure operator / business owner
Environment: staging preferred; production only with approval
Source docs: `docs/BACKUP_RECOVERY_VERIFICATION.md`, `docs/DISASTER_RECOVERY.md`, `scripts/backup.sh`, `scripts/verify-backup.sh`, `scripts/restore.sh`

### Steps

1. Run dry runs first. The verify script requires a backup path even in dry-run mode.

```bash
DRY_RUN=1 bash scripts/backup.sh
bash scripts/verify-backup.sh /srv/smartbiz/backups/<backup-name>.dump.gz --dry-run
bash scripts/restore.sh --dry-run /srv/smartbiz/backups/<backup-name>.dump.gz
```

2. Create a real database backup.

```bash
BACKUP_DIR=/srv/smartbiz/backups bash scripts/backup.sh
```

3. Verify the real archive, checksum and manifest.

```bash
bash scripts/verify-backup.sh /srv/smartbiz/backups/<backup-name>.dump.gz
gunzip -c /srv/smartbiz/backups/<backup-name>.dump.gz | pg_restore --list
```

4. Archive the media volume separately. Confirm the Compose project name and volume prefix before running these commands.

```bash
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
BACKUP_DIR=/srv/smartbiz/backups
docker run --rm \
  -v smartbiz_media-data:/data \
  -v "$BACKUP_DIR:/backup" \
  alpine:3.20 \
  tar -czf "/backup/smartbiz-media-$STAMP.tgz" -C /data .
```

5. Configure and verify scheduled database backups.

```bash
crontab -l
```

Expected schedule from the disaster recovery doc:

```cron
0 */6 * * * cd /srv/smartbiz && BACKUP_DIR=/srv/smartbiz/backups BACKUP_RETENTION_DAYS=30 bash scripts/backup.sh >> /var/log/smartbiz-backup.log 2>&1
```

6. Create a staging environment with the same Compose configuration. Seed known data and record table counts, sales totals, payment totals, customer debt, stock balances, audit logs and sync operation counts. Record a known media file checksum.

7. Mutate or delete staging data and media, then run the database restore drill.

```bash
bash scripts/restore.sh --dry-run /srv/smartbiz/backups/<backup-name>.dump.gz
CONFIRM_RESTORE=yes bash scripts/restore.sh /srv/smartbiz/backups/<backup-name>.dump.gz
```

Restore the media archive:

```bash
docker run --rm \
  -v smartbiz_media-data:/data \
  -v /srv/smartbiz/backups:/backup \
  alpine:3.20 \
  sh -c 'tar -xzf /backup/smartbiz-media-<media-stamp>.tgz -C /data'
```

8. After restore, verify health, authentication, business data, recent sales, payments, customer debt, stock balances, audit logs, API synchronisation, PWA offline flow and the recorded media file checksum match the pre-drill snapshot. Replace `<production-domain>` with the staging hostname during a staging drill.

```bash
curl -fsS https://<production-domain>/health/
docker compose --env-file .env.production -f docker-compose.production.yml ps
docker compose --env-file .env.production -f docker-compose.production.yml logs --tail=100 backend
bash scripts/backup.sh
```

9. Test rollback from a deliberately failed deployment: stop writes if needed, check out the previous known-good commit/tag, run `bash scripts/deploy.sh`, and verify health and data again.

```bash
git rev-parse HEAD
git checkout <previous-tag-or-commit>
bash scripts/deploy.sh
```

10. Agree and publish RPO/RTO targets with the business owner. Confirm offsite copies and encryption at rest.

### Required evidence

- Database backup filename, timestamp, byte size, SHA-256 and manifest.
- `pg_restore --list` output.
- Media archive filename, timestamp, byte size and a known media file checksum.
- Cron output and recent backup log.
- Pre-drill and post-drill data counts/totals, including payments, customer debt, audit logs and sync operations.
- Restore duration, rollback duration and operator names.
- RPO/RTO approval and offsite/encryption evidence.

### Pass criteria

- Real database backup passes gzip, checksum and manifest verification.
- Media archive restores the recorded files and checksum.
- Staging restore matches the recorded snapshot.
- Rollback drill returns the stack to a healthy known-good release.
- RPO/RTO are agreed and backups are stored offsite with encryption at rest.

---

## Gate 6 — PWA and real-device offline QA

Owner: mobile QA
Environment: physical Android Chrome and iPhone Safari
Source docs: `docs/SYNC_PROTOCOL.md`, `docs/LAUNCH_CHECKLIST.md`, `docs/OUTSTANDING_DEFECTS.md`

### Steps

1. Install the PWA on Android Chrome and iPhone Safari and launch from the home-screen icon. Confirm manifest name, icon and offline page.

2. Open the installed application while online, then open it offline from the home screen.

3. While offline, record a sale, expense and customer. Refresh and reopen the browser. Confirm records remain in the queue and are not shown as server-confirmed.

4. Restore connectivity. Confirm server acknowledgement appears only after a successful response.

5. Interrupt a request and repeat synchronisation. Confirm one server record and one idempotency key.

6. Force an insufficient-stock rejection and a changed cached stock version. Confirm each conflict is visible and requires explicit correction.

7. Confirm stale `syncing` operations recover at startup and bounded retries stop with an explicit failure message after five attempts.

8. Confirm logout, token expiry and user change clear IndexedDB business data and pending operations.

### Required evidence

- Device model, OS version and browser version.
- Installation screenshots and offline home-screen launch.
- Offline sale/expense/customer records and queue screenshots.
- Reconnect/sync screenshots and server records.
- Conflict/idempotency evidence.
- Notes on any failed attempts and resolution.

### Pass criteria

- PWA installs and launches offline on both physical devices.
- Offline records survive refresh/reopen and sync exactly once.
- Conflicts and retry limits are visible and require explicit action.
- Local data clears on logout/token expiry/user change.

---

## Gate 7 — Manual accessibility and responsive QA

Owner: accessibility QA
Environment: desktop browser, Android Chrome, iPhone Safari
Source docs: `docs/LAUNCH_CHECKLIST.md`, `MASTER_PROMPT.md:1241-1279`
Repository baseline: `8ea1ba9` added skip links, `main id="main-content"` targets, gold focus outlines, `aria-current` navigation, screen-reader-safe sync status and WCAG contrast fixes; `c1757f2` added validated per-business brand colors. Automated axe passes on 17 routes across Chromium, Android and WebKit in current CI run `46380894935`; this does not replace the manual checks below.

### Steps

1. Complete keyboard-only navigation for dashboard, sales, products, inventory, customers, expenses, reports, settings, `/terms` and `/privacy`.

2. Confirm visible focus states, logical tab order, no keyboard traps and accessible dialogs/forms.

3. Test screen-reader navigation with VoiceOver on iPhone Safari and TalkBack on Android Chrome.

4. Test 200% zoom and small/large viewport layouts.

5. Confirm touch targets are at least 44px and error/loading states are announced visibly.

### Required evidence

- Signed device/browser checklist.
- Screen-reader notes.
- Zoom and responsive screenshots.
- List of issues and resolutions.

### Pass criteria

- All tested routes are operable by keyboard and screen reader.
- No keyboard traps or inaccessible critical actions.
- Layout remains usable at 200% zoom and on mobile/desktop breakpoints.

---

## Gate 8 — Performance profiling

Owner: performance QA / maintainer
Environment: production-like staging and local non-production dataset
Source docs: `docs/PERFORMANCE_REPORT.md`, `frontend/e2e/performance.spec.ts`, `frontend/scripts/check-bundle-size.mjs`

### Steps

1. Confirm the local bundle gate and performance spec passed for the reviewed commit.

```bash
cd frontend
npm run check:bundle
E2E_PYTHON=python DJANGO_DEV_PORT=8001 npm run test:e2e
```

2. Run Lighthouse or equivalent measurement for dashboard, sales, inventory and reports routes. Record LCP, INP, CLS, TBT and overall score.

3. Repeat with throttled network and CPU on emulated mobile and at least one real device.

4. Use the local-only large-data seed for list/report and sync throughput measurement. Never use it in production.

```bash
cd ../backend
python manage.py seed_performance_data --force
```

5. Re-run critical performance checks after production deployment and record actual values.

### Required evidence

- Lighthouse reports or equivalent output.
- Throttled network/CPU settings and results.
- Large-dataset sizes and timing results.
- Production-like post-deployment results.

### Pass criteria

- No severe Core Web Vitals regressions on critical routes.
- Large datasets remain usable for list/report/sync journeys.
- Production-like results are recorded and accepted.

---

## Gate 9 — Commercial launch readiness

Owner: business owner
Environment: product/business process
Source docs: `docs/LAUNCH_CHECKLIST.md`, `docs/POST_LAUNCH_IMPROVEMENTS.md`

### Steps

1. Onboard five pilot businesses using approved test or production accounts according to the accepted scope.

2. Collect and store customer feedback.

3. Confirm pricing presented to users matches the seeded plans and entitlement enforcement.

4. Record billing decision: verified provider integration or formal acceptance that billing is out of scope.

5. Establish support process: intake channel, response expectations, escalation owner and incident path.

6. Confirm product documentation is published for users and operators.

### Required evidence

- Pilot business list without sensitive secrets.
- Feedback summary.
- Pricing screenshots and subscription behaviour.
- Billing decision.
- Support process document.
- User/operator documentation location.

### Pass criteria

- Five pilot businesses are onboarded.
- Feedback is collected.
- Pricing behaviour is verified.
- Billing scope is accepted or integrated.
- Support process and documentation are available.

---

## Final launch decision

Complete this section only after all evidence is attached.

| Gate | ID | Status | Evidence link/path | Owner | Date |
|---|---|---|---|---|---|
| Repository baseline | G0 | NOT EXECUTED / PASS / ACCEPTED RISK |  |  |  |
| VPS, DNS, TLS, firewall, secrets | G1 | NOT EXECUTED / PASS / ACCEPTED RISK |  |  |  |
| Production deployment | G2 | NOT EXECUTED / PASS / ACCEPTED RISK |  |  |  |
| HTTPS, smoke, monitoring | G3 | NOT EXECUTED / PASS / ACCEPTED RISK |  |  |  |
| Auth, SMTP, subscription, legal | G4 | NOT EXECUTED / PASS / ACCEPTED RISK |  |  |  |
| Backup, restore, rollback, RPO/RTO | G5 | NOT EXECUTED / PASS / ACCEPTED RISK |  |  |  |
| PWA and real-device offline QA | G6 | NOT EXECUTED / PASS / ACCEPTED RISK |  |  |  |
| Accessibility and responsive QA | G7 | NOT EXECUTED / PASS / ACCEPTED RISK |  |  |  |
| Performance profiling | G8 | NOT EXECUTED / PASS / ACCEPTED RISK |  |  |  |
| Commercial readiness | G9 | NOT EXECUTED / PASS / ACCEPTED RISK |  |  |  |

Decision: **NO-GO / CONTROLLED PILOT ONLY / FULL LAUNCH**

Business owner name: ____________________

Signature/approval reference: ____________________

Scope of accepted risks, if any: ____________________

Decision date: ____________________
