# Final Test Results

Compiled: 2026-11-29
Audited commit: `2086ab3`

These results combine local verification performed during Phase 7 and GitHub Actions evidence after the Phase 7 push. The Phase 8 auditors did not independently re-run the suites; no result below is inferred beyond the recorded evidence.

## GitHub Actions

Run: `46266692336`
Trigger: push to `develop`
Conclusion: **success**

| Job | Result | Duration | Evidence |
|---|---|---|---|
| backend | passed | 1m 7s | `python manage.py check`, `migrate --noinput`, `pytest --cov=apps`, `pip-audit`, `bandit` all green |
| frontend | passed | 35s | `npm ci`, `lint`, `typecheck`, `test`, `test:coverage`, `build`, `npm audit` all green |
| production | passed | 38s | Compose config validation and both production image builds green |
| e2e | passed | 3m 34s | Playwright install, `npm run test:e2e`, artifact upload green |

Non-blocking annotations: GitHub reported Node.js 20 action deprecation warnings for `actions/checkout@v4` and `actions/setup-node@v4`; the jobs still completed successfully.

## Local frontend

Commands run from `frontend`:

```powershell
npm run lint
npm run typecheck
npm test
npm run test:coverage
npm run build
npx playwright test --reporter=dot
```

Results:

- Lint passed with `--max-warnings 0`.
- TypeScript typecheck passed.
- Vitest: `5` files, `39` tests passing.
- Coverage: `56.32%` statements, `49.95%` branches, `49.22%` functions, `58.96%` lines.
- Build passed; Vite emitted a non-blocking chunk-size warning and Rollup annotations from `zod`.
- Playwright: `102` tests collected, `100` passed, `2` skipped.
- Full output: `C:\Users\SOLUTION\.local\share\opencode\tool-output\tool_225a0a988001S3hiF3dGMmFidA`.
- Skips are the onboarding journey on non-Chromium projects.

## Local backend

Commands run with system Python `3.14.8` because no `.venv` was present:

```powershell
python -m pip install -r requirements.txt
python manage.py check
python manage.py makemigrations --check --dry-run
python -m pytest --cov=apps
```

Results:

- `System check identified no issues (0 silenced).`
- `No changes detected`.
- `82` tests passed.
- Coverage: `90%`.

## Deployment configuration

```powershell
docker compose --env-file .env.production.example -f docker-compose.production.yml config --quiet
bash -n scripts/deploy.sh scripts/backup.sh scripts/restore.sh infrastructure/docker/backend-entrypoint.sh
git diff --check
```

Results:

- Compose config validation passed.
- Rendered backend healthcheck includes `Host: smartbiz.example.com` and `X-Forwarded-Proto: https`.
- All shell scripts passed `bash -n`.
- `git diff --check` reported only LF→CRLF warnings, no whitespace errors.
- Production image builds passed in CI.
- Local Docker image builds and container smoke tests were not run because the Docker daemon was unavailable.

## Not executed or not evidenced

- Actual production deployment on a VPS.
- Backup creation integrity check and restore drill.
- Real Android Chrome or iPhone Safari device checklist.
- Manual keyboard/screen-reader/zoom accessibility audit.
- Lighthouse or production-like performance profiling.
- Full Prompt 12 business scenario as a single automated test.
- Dynamic exploitation of security findings in `docs/FINAL_SECURITY_AUDIT.md`.
- Local `bandit`, `pip-audit` and `safety` runs; CI covered `pip-audit` and `bandit`.

## Interpretation

Automated regression coverage is strong and green on the current commit. However, green tests do not close Critical launch gates such as production deployment verification, backup restoration, real-device PWA checks and legal/privacy readiness. See `docs/PRODUCTION_READINESS_REPORT.md` for the final decision.
