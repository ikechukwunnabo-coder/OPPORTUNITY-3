# SMARTBIZ - Pre-Implementation Plan

Status: Updated planning baseline. No application code has been created.

## 1. Objective

Prepare a verified, evidence-backed implementation path for SMARTBIZ by Ben Digital Solutions using `MASTER_PROMPT.md` as the controlling specification.

SMARTBIZ is an offline-first Progressive Web App for small-business owners to track sales, inventory, expenses, customers, debts, suppliers, purchases and profit. This plan explicitly retains the full master-prompt scope. No requirement has been removed; items may be sequenced, but none are dropped.

## 2. Current workspace state

- Workspace: `C:\Users\SOLUTION\Desktop\SOFTWARE_PROJECT\OPPORTUNITY 3`
- Existing files:
  - `MASTER_PROMPT.md`
  - `IMPLEMENTATION_PLAN.md`
- Git repository: not yet initialised
- Dependencies installed: none
- Application code: none
- Plan mode: exited; implementation may proceed only after this plan is approved

## 3. Environment findings

| Tool | Version | Planning implication |
|---|---:|---|
| Node.js | v20.18.0 | Use Vite 6.x or another Node 20-compatible line. Do not assume Vite 7 works; verify engine requirements before pinning. |
| npm | 11.19.0 | Compatible with the Node 20 toolchain. |
| Python | 3.14.8 | Very new. Do not assume Django/DRF support it. Prefer Docker images with a supported Python version for backend development. |
| pip | 26.2.1 | Available. Verify package compatibility before installation. |
| Git | 2.46.0 | Initialise repository before implementation. |
| Docker | 29.7.2 | Available. Use for PostgreSQL and preferably backend runtime isolation. |
| Docker Compose | v5.4.0 | Available. Use for local development services. |

## 4. Controlling documents and precedence

1. `MASTER_PROMPT.md` - extracted from the shared ChatGPT conversation; contains all 12 phase prompts, 4 auxiliary prompts, folder structure, launch checklist, development strategy and first action.
2. `IMPLEMENTATION_PLAN.md` - governs sequencing, gates, scope decisions, risks and verification.

If the two documents conflict, stop and resolve the conflict explicitly before proceeding. The master prompt defines **what** must be built; this plan defines **how and when** it will be built and verified.

## 5. Scope decision log

These decisions close the previously identified scope gaps.

| Decision | Resolution |
|---|---|
| Full master scope | Retained. Suppliers, purchases, purchase items, subscriptions, multi-user foundations, audit logging, settings and all 20 core modules remain in scope. |
| Customer segments | All five segments from Prompt 01 remain target users. Fashion/cosmetics may be used as the beachhead for validation and sample data, but no segment is removed from the product requirements. |
| Offline-first | Retained as a locked product decision. Phase 1 must establish offline-compatible architecture foundations; the full sync engine is implemented in Phase 5. It is not deferred as an optional feature. |
| MVP sequencing | Modules may be delivered in phases, but sequencing is not scope reduction. Every module in `MASTER_PROMPT.md:98-119` must appear in the delivery plan. |
| Pricing | One-time and SaaS pricing remain hypotheses to validate with real pilots. No pricing option is discarded at planning stage. |
| Repository name | `smartbiz-by-ben-digital-solutions` |
| Git branching | `main`, `develop`, `feature/*`, `fix/*`, pull requests required, tests required before merge. |
| Validation | Customer validation runs in parallel with technical phases. It is not a substitute for implementation and implementation is not a substitute for validation. |
| Dependency versions | Verify mutually compatible stable versions before pinning. Use Dockerised supported Python for Django/DRF; use Node 20-compatible frontend packages. |

## 6. Requirement coverage matrix

| Master prompt source | Requirement | Covered by plan |
|---|---|---|
| Prompt 01 | Product identity, objectives, five target segments, 20 core modules, brand design, engineering rules | Sections 5, 7 Phase 1-8 |
| Prompt 02 | Monorepo, frontend/backend/infrastructure/docs setup, compatible stable versions, no business modules in foundation | Section 7 Phase 1 |
| Prompt 03 | Design tokens, Inter, responsive screens, full screen inventory, sample data, button actions, accessibility | Section 7 Phase 2 |
| Prompt 04 | 20 models, DB constraints, ledger, financial distinctions, atomic transactions, ERD/model/relationship docs, sample data | Section 7 Phase 3 |
| Prompt 05 | Full DRF API surface, services, permissions, validation, OpenAPI, throttling, tests, business isolation | Section 7 Phase 3 |
| Prompt 06 | Frontend/backend integration, full dashboard metrics, real data, loading/error/session handling | Section 7 Phase 4 |
| Prompt 07 | Financial rules, inventory rules, all ten test scenarios, accounting specification | Section 7 Phase 4 |
| Prompt 08 | Offline requirements, IndexedDB stores, sync engine, conflict handling, browser/device tests | Section 7 Phase 1 foundations and Phase 5 |
| Prompt 09 | Authentication, authorisation, web, offline and infrastructure security audit | Section 7 Phase 6 |
| Prompt 10 | Backend/frontend/E2E tests, 18 journeys, performance, accessibility, release rules | Section 7 Phase 6 |
| Prompt 11 | Production deployment tasks, created files, security, pre/post deployment verification | Section 7 Phase 7 |
| Prompt 12 | 20-item audit, business scenario, expected results, deliverables, launch decision | Section 7 Phase 8 |
| Prompt A | AI code review | Section 8 |
| Prompt B | Error and bug fixing | Section 8 |
| Prompt C | UX improvement | Section 8 |
| Prompt D | International expansion | Section 8 |
| Folder structure | All directories and docs in `MASTER_PROMPT.md:1186-1237` | Sections 7 Phase 1 and Phase 7 |
| Launch checklist | Application, Offline, Security, Infrastructure, Commercial launch | Section 7 Phase 8 |
| Development strategy | Ten-stage roadmap | Section 7 Phase 0-8 mapping |
| First action | Start with Prompt 01 then Prompt 02 | Section 13 |

## 7. Phase-by-phase plan

### Phase 0 - Planning and approval

**Goal:** Freeze scope, risks, gates and decisions before implementation.

**Work:**
- Review `MASTER_PROMPT.md` and this plan.
- Confirm the scope decision log in section 5.
- Confirm repository name and Git branching policy.
- Confirm that validation interviews start in parallel.

**Exit gate:**
- Written approval of this plan.
- No unresolved contradictions between documents.

**Deliverable:** Approved plan.

---

### Phase 1 - Project foundation (Prompts 01-02)

**Goal:** Establish repository, environments, documentation, CI foundations and offline-compatible architecture decisions without implementing business modules.

**Work:**
- Initialise Git repository with `main` and `develop` branches.
- Create monorepo folders:
  - `frontend/`
  - `backend/`
  - `infrastructure/`
  - `docs/`
  - `scripts/`
  - `.github/workflows/`
- Create root files:
  - `README.md`
  - `.gitignore`
  - `.env.example`
  - `docker-compose.yml`
- Initialise React + TypeScript + Vite frontend.
- Install and configure Tailwind CSS, React Router, TanStack Query, React Hook Form, Zod, ESLint and Prettier.
- Establish reusable UI component folders.
- Initialise Django + DRF backend.
- Configure PostgreSQL.
- Configure environment-based settings.
- Configure CORS and secure API defaults.
- Establish modular Django applications for all planned domains.
- Configure pytest and pytest-django.
- Create development Dockerfiles.
- Create Docker Compose for local development.
- Configure PostgreSQL service and health checks.
- Add Redis only if required by the implementation; document the decision.
- Create documentation:
  - `docs/PRD.md`
  - `docs/ARCHITECTURE.md`
  - `docs/DEVELOPMENT_SETUP.md`
  - `docs/TECHNICAL_DECISIONS.md`
  - `docs/ENVIRONMENT_VARIABLES.md`
  - `docs/DATABASE.md`
  - `docs/API.md`
  - `docs/SECURITY.md`
  - `docs/TESTING.md`
  - `docs/DEPLOYMENT.md`
- Create initial CI workflow skeleton for lint and tests.
- Record offline-first architecture foundations in `docs/ARCHITECTURE.md`:
  - UUID-based records
  - idempotency keys
  - sync operation model
  - local-first data ownership rules
  - conflict-resolution principles
- Verify stable, mutually compatible dependency versions before pinning.
- Avoid unnecessary dependencies.

**Verification gate:**
- Frontend starts successfully.
- Backend starts successfully.
- Database connectivity confirmed.
- Initial frontend lint/typecheck/build runs.
- Initial backend checks and tests run.
- Docker Compose configuration validates.
- Setup instructions reproduce from a clean checkout.
- Any unresolved errors are reported, not hidden.
- No business modules implemented yet.

**Deliverable:** Reproducible development environment and architecture baseline.

---

### Phase 2 - UI/UX design system and screens (Prompt 03)

**Goal:** Build the responsive interface shell and design system using the exact brand specification.

**Work:**
- Implement exact colours:
  - Navy `#142B4A`
  - Deep navy `#0B1F36`
  - Warm ivory `#F8F5EE`
  - Gold `#C9A45C`
  - White `#FFFFFF`
  - Success `#16834A`
  - Warning `#D99A26`
  - Error `#C63C3C`
- Use Inter typography or a documented accessible fallback.
- Implement responsive desktop, tablet and mobile layouts.
- Implement collapsible desktop sidebar and mobile bottom navigation.
- Create reusable cards, tables, forms, buttons, charts and loading/empty/success/error states.
- Create the full screen inventory:
  - Authentication: Login, Registration, Forgot password, Reset password, Email verification.
  - Onboarding: Welcome, Business information, Business category, Currency and timezone, Initial product setup.
  - Main application: Dashboard, Sales list, New sale, Sale details, Product list, Add product, Edit product, Inventory overview, Inventory adjustments, Expense list, Add expense, Customer list, Customer profile, Customer debt records, Supplier list, Purchase records, Reports, Settings, Synchronisation status.
- Use realistic sample data clearly separated from production data.
- Ensure every visible button has a defined action or explicit disabled/placeholder state.
- Ensure mobile-first workflows for non-technical users.

**Verification gate:**
- All screens render on mobile, tablet and desktop breakpoints.
- No static dashboard is represented as functioning.
- Accessibility basics verified: labels, contrast, keyboard focus.
- Design tokens are centralised, not hardcoded across screens.

**Deliverable:** Responsive UI shell and design system.

---

### Phase 3 - Database architecture and backend API (Prompts 04-05)

**Goal:** Implement the complete data model and tested API surface for the full master scope.

**Work:**
- Create all 20 models from Prompt 04:
  - Users
  - Businesses
  - Business settings
  - Business memberships foundation
  - Product categories
  - Products
  - Customers
  - Suppliers
  - Sales
  - Sale items
  - Payments
  - Expenses
  - Expense categories
  - Purchases
  - Purchase items
  - Inventory movements
  - Inventory adjustments
  - Synchronisation operations
  - Audit logs
  - Subscription plans and subscription records
- Apply DB requirements:
  - UUID primary keys where appropriate
  - `DecimalField` for money
  - suitable decimal precision for quantities
  - foreign-key constraints
  - appropriate indexes
  - unique business-level transaction references
  - timestamps
  - soft deletion where appropriate
  - preservation of completed financial transaction history
  - constraints preventing invalid records
  - strict business-level data isolation
  - future multi-currency support
- Implement inventory movement ledger supporting:
  - opening stock
  - stock purchases
  - sales
  - returns
  - adjustments
  - damaged goods
  - stock corrections
- Do not depend exclusively on manually editable stock quantities.
- Preserve unit cost at transaction time.
- Distinguish sales revenue, payments received, customer outstanding debt, supplier outstanding debt, COGS, operating expenses, owner contributions and owner withdrawals.
- Use atomic database transactions for sales, inventory and payment operations.
- Create and apply migrations.
- Produce ERD documentation, model documentation, database relationship documentation, sample development data and automated model tests.
- Implement the full DRF API surface from Prompt 05:
  - Authentication: registration, login, logout, password reset, email verification, current user profile.
  - Business: registration, profile, settings.
  - Products: CRUD, search, filtering.
  - Inventory: movements, opening stock, purchases, sales deductions, adjustments, balance, low-stock alerts.
  - Sales: create, retrieve, list, payments, credit sales, reverse/void with audit records, receipt data.
  - Expenses: create, update permitted records, retrieve, categorise, filter by date.
  - Customers: CRUD, transaction history, outstanding balances, debt repayments.
  - Suppliers: CRUD, purchase history, outstanding supplier balances.
  - Purchases: creation, items, supplier payments, inventory updates.
  - Reports: sales summaries, expense summaries, inventory summaries, customer debt reports, profit and loss calculations.
- Apply engineering requirements: serializers, service layers, permission classes, validation, atomic transactions, pagination, filtering/search, consistent error responses, OpenAPI documentation, API throttling, comprehensive automated tests.
- Enforce that every business-specific query verifies authenticated access to that business.
- Never trust a frontend-supplied business ID without ownership/membership checks.

**Verification gate:**
- Migrations apply cleanly from scratch.
- Model and API tests pass.
- Cross-business access attempts fail.
- Financial values use decimal types.
- Inventory ledger tests cover opening stock, purchases, sales, returns, adjustments, damaged goods and stock corrections.
- Atomic transaction tests pass.
- ERD, model, relationship and API documentation are complete.
- Sample development data is available and clearly labelled.

**Deliverable:** Complete documented and tested backend.

---

### Phase 4 - Frontend/backend integration and financial engine (Prompts 06-07)

**Goal:** Connect every implemented frontend workflow to real backend data and make profit/inventory calculations trustworthy.

**Work:**
- Implement all integration items:
  - Authentication flows
  - Protected application routes
  - Business onboarding
  - Product management
  - Inventory management
  - Sales management
  - Expense management
  - Customer management
  - Supplier management
  - Purchase management
  - Reports and dashboards
- Use a centralised API client.
- Use TanStack Query for server state and cache invalidation.
- Use React Hook Form and Zod for forms.
- Implement consistent loading states and user-friendly error messages.
- Handle expired sessions.
- Prevent duplicate form submissions.
- Implement pagination, responsive tables and mobile cards.
- Ensure all forms are accessible.
- Build dashboard from actual backend data showing:
  - Today's sales
  - Monthly sales
  - Expenses
  - Gross profit
  - Operating profit
  - Outstanding customer debt
  - Inventory valuation
  - Low-stock products
  - Recent transactions
- Implement all financial rules:
  - Gross sales vs net sales
  - Discounts
  - Weighted-average COGS
  - Gross profit
  - Operating expenses
  - Operating profit
  - Cash, bank transfer and POS payments tracked separately
  - Partial payments
  - Credit sales
  - Debt repayments separate from new sales
  - Owner contributions separate from business revenue
  - Owner withdrawals separate from operating expenses
- Implement all inventory rules:
  - Every stock movement recorded
  - Sales reduce inventory
  - Purchases increase inventory
  - Returns create reversing movements
  - Adjustments have reasons
  - Accidental negative inventory prevented
  - Historical purchase costs preserved
  - Inventory discrepancies detected
  - Inventory reconciliation provided
- Use atomic database transactions.
- Create comprehensive tests for:
  - Fully paid sales
  - Credit sales
  - Partially paid sales
  - Customer repayments
  - Discounts
  - Product returns
  - Purchase price changes
  - Inventory adjustments
  - Cancelled transactions
  - Multiple payments
- Produce an accounting calculation specification documenting formulas and assumptions.

**Verification gate:**
- Dashboard values match manual calculations.
- No hardcoded production metrics.
- Every implemented frontend action communicates correctly with the backend.
- Duplicate transaction submission is prevented.
- All ten financial/inventory scenarios pass.
- Application is not represented as a substitute for complete accounting software.

**Deliverable:** Working core workflows with verified calculations.

---

### Phase 5 - Offline-first PWA (Prompt 08)

**Goal:** Implement reliable offline transaction recording and synchronisation as a locked product requirement.

**Work:**
- Configure service worker and PWA manifest.
- Implement offline capabilities:
  - Open previously installed application
  - Access cached business information
  - View previously synchronised products
  - Record sales
  - Record expenses
  - Record customer information where supported
  - Maintain local transaction queue
  - View pending transactions
  - Retry failed synchronisation
- Create IndexedDB stores via Dexie.js for:
  - Products
  - Categories
  - Customers
  - Sales
  - Sale items
  - Expenses
  - Inventory snapshots
  - Pending operations
  - Synchronisation metadata
- Implement sync engine:
  - UUID for every local operation
  - persist operation before showing success
  - unique idempotency keys
  - operation statuses
  - network restoration detection
  - queued operation synchronisation
  - exponential backoff for temporary failures
  - preserve failed operations for inspection
  - dependent operations processed in order
  - server acknowledgements recorded
  - duplicate submissions prevented
  - expired authentication handled
  - manual synchronisation
  - pending and failed counts displayed
- Implement conflict handling:
  - stale product and inventory detection
  - overselling detection
  - no silent server-data overwrite
  - clear conflict resolution
  - original transaction preserved
  - corrective action required on server validation failure
- Do not rely exclusively on browser Background Sync.
- Synchronise on app start, app activation, network return and manual request.
- Never delete unsynchronised records automatically.
- Never display server-confirmed status before acknowledgement.
- Document the complete synchronisation protocol.

**Verification gate:**
- Tested on Android Chrome and iPhone Safari.
- Transactions survive browser refresh, browser closure and device restart.
- Interrupted requests do not create duplicates.
- Repeated synchronisation requests are safe.
- Unsynchronised records are never auto-deleted.
- Stock conflicts are visible and require explicit resolution.
- Server acknowledgement is required before confirmed status.

**Deliverable:** Tested offline-first engine.

---

### Phase 6 - Security and QA (Prompts 09-10)

**Goal:** Harden the product and prove quality with explicit evidence.

**Work:**
- Conduct security review covering:
  - Authentication: password security, session management, authentication expiry, password reset security, brute-force protection.
  - Authorisation: business ownership verification, cross-business data access, API permission enforcement, object-level access control.
  - Web security: SQL injection, XSS, CSRF, CORS misconfiguration, security headers, input validation, file upload validation, rate limiting.
  - Offline security: IndexedDB exposure, cached sensitive information, session expiry while offline, local data deletion, pending transaction protection, service worker caching rules.
  - Infrastructure: secret management, HTTPS, database access, backup encryption, log exposure, dependency vulnerabilities, Docker security.
- Identify and classify vulnerabilities by severity.
- Fix critical and high-severity issues.
- Add regression tests.
- Ensure production secrets are never committed.
- Review all business-specific API endpoints.
- Verify users cannot access another business's information.
- Verify secure session handling.
- Document unresolved risks.
- Run automated security checks and dependency scans.
- Do not claim the application is completely secure.
- Build QA programme:
  - Backend: unit, model, API, permission, financial calculation, inventory and synchronisation tests.
  - Frontend: component, form validation, navigation, API integration and error-state tests.
  - End-to-end Playwright journeys:
    1. New user registration.
    2. Business onboarding.
    3. Product creation.
    4. Inventory opening balance.
    5. Sales recording.
    6. Multiple payment methods.
    7. Credit sales.
    8. Debt repayment.
    9. Expense recording.
    10. Purchase recording.
    11. Dashboard calculations.
    12. CSV export.
    13. Offline transaction creation.
    14. Browser refresh while offline.
    15. Device reconnection.
    16. Duplicate synchronisation requests.
    17. Failed synchronisation recovery.
    18. Cross-business access attempts.
- Performance checks: frontend loading, API response times, realistic data volumes, slow queries, concurrent transaction handling.
- Accessibility checks: keyboard navigation, colour contrast, form labels.
- Release rules: critical tests pass, high-severity defects resolved, financial calculations verified, offline integrity demonstrated, security regression tests pass.
- Generate test report, defect register, coverage report and release readiness assessment.
- Never hide or skip failing tests.

**Verification gate:**
- All release rules satisfied.
- Security audit report includes evidence and limitations.
- All 18 E2E journeys pass or are explicitly blocked with severity classification.

**Deliverable:** Verified security and QA evidence pack.

---

### Phase 7 - Production deployment (Prompt 11)

**Goal:** Deploy to a controlled production environment after full verification.

**Work:**
- Prepare production Dockerfiles.
- Prepare `docker-compose.production.yml`.
- Configure Nginx.
- Configure HTTPS certificates.
- Configure Django production settings.
- Configure secure environment variables.
- Configure PostgreSQL.
- Configure database migrations.
- Configure static files.
- Configure media storage.
- Configure application health checks.
- Configure structured logging.
- Configure monitoring.
- Configure automated database backups.
- Configure backup restoration procedures.
- Configure deployment rollback procedures.
- Configure firewall rules.
- Configure database network restrictions.
- Configure production CORS and CSRF settings.
- Configure domain and DNS requirements.
- Create:
  - Frontend Dockerfile if required by chosen serving architecture
  - Backend Dockerfile
  - Nginx configuration
  - `.env.production.example`
  - Deployment scripts
  - Backup scripts
  - Restore scripts
  - `docs/PRODUCTION_DEPLOYMENT.md`
  - `docs/DISASTER_RECOVERY.md`
- Never place secrets in GitHub.
- Never expose PostgreSQL publicly.
- Never use Django `DEBUG=True` in production.
- Never deploy with development credentials.
- Do not run destructive database commands without explicit safeguards.

**Verification gate:**
- Full test suite passes before deployment.
- After deployment verify:
  - HTTPS
  - Authentication
  - Database connectivity
  - Application health
  - PWA installation
  - Offline functionality
  - Transaction synchronisation
  - Backups
- Only report successful deployment after verifying the actual environment.

**Deliverable:** Deployed and verified production environment.

---

### Phase 8 - Final audit and controlled pilot (Prompt 12)

**Goal:** Decide whether SMARTBIZ is production-ready, pilot-only or not ready.

**Work:**
- Act as independent CTO and Software Quality Auditor.
- Do not assume previous phases were completed correctly.
- Inspect actual source code, database schema, API endpoints, frontend screens, offline engine, infrastructure and documentation.
- Audit all 20 items from `MASTER_PROMPT.md:994-1015`:
  1. Functional completeness
  2. Database integrity
  3. Financial calculation accuracy
  4. Inventory accuracy
  5. Offline transaction reliability
  6. Synchronisation reliability
  7. Authentication
  8. Authorisation
  9. Business data isolation
  10. Application security
  11. Mobile responsiveness
  12. PWA installation
  13. Accessibility
  14. Performance
  15. Backup and recovery
  16. Deployment configuration
  17. Monitoring and logging
  18. Documentation
  19. Subscription readiness
  20. Legal and privacy readiness
- Run the fashion-retailer scenario from `MASTER_PROMPT.md:1017-1064`, including offline sale and reconnection.
- Verify stock, revenue, payments, debt, COGS, gross profit, operating expenses, operating profit, synchronisation, duplicate prevention and transaction history.
- Produce:
  - Production readiness report
  - Security audit summary
  - Test results
  - Outstanding defects register
  - Performance report
  - Backup and recovery verification
  - Deployment checklist
  - Launch checklist
  - Recommended post-launch improvements
- Classify findings as Critical, High, Medium or Low.
- Do not mark production-ready if critical issues remain.
- Do not invent test results.
- Clearly distinguish verified functionality from assumptions and untested functionality.
- Final decision must be one of:
  1. Ready for production
  2. Ready for controlled pilot only
  3. Not ready for release

**Verification gate:**
- Evidence supports the final decision.
- Launch checklist from `MASTER_PROMPT.md:1241-1279` is complete or gaps are explicitly accepted.

**Deliverable:** Evidence-backed launch decision.

## 8. Auxiliary prompt schedule

| Prompt | When to use |
|---|---|
| Prompt A - AI Code Review | After every implementation phase and before every merge; additionally before security audit and final launch. |
| Prompt B - Fix Errors and Bugs | Whenever tests fail, logs show errors, or pilot users report defects. Root cause first; no hidden errors or disabled failing tests. |
| Prompt C - Improve User Experience | After Phase 2 design review, before pilot launch, and after each round of pilot feedback. |
| Prompt D - Prepare for International Expansion | During Phase 3 architecture review to avoid hardcoded currency/date/tax assumptions, and again before any expansion beyond Nigeria. |

## 9. Governance and development standards

- Git and GitHub for source control.
- `main` is protected; work happens on `develop`, `feature/*` and `fix/*` branches.
- Pull requests required for all changes.
- Tests and lint/typecheck required before merge.
- Separate development, staging and production environments.
- Database migrations under version control.
- Documented API endpoints.
- Automated tests before merging.
- Regular security reviews.
- No production deployment without tested backup and rollback plan.
- Before implementing any feature:
  - inspect existing codebase
  - understand existing architecture
  - identify dependencies
  - prepare an implementation plan
- After implementation:
  - run appropriate tests
  - check for regressions
  - fix errors
  - update documentation
  - report what was completed
- Do not replace working functionality unnecessarily.
- Do not create fake functionality, dummy buttons or misleading success messages.
- Do not claim functionality works unless implemented and tested.
- Do not expose secrets in source code, logs or frontend bundles.
- If a requirement is ambiguous, document the ambiguity and propose the safest implementation rather than inventing business rules.

## 10. Parallel validation workstream

Technical work does not replace customer validation.

| Step | Target |
|---|---:|
| Business owners interviewed | 20 |
| Interested prospects | 10 |
| Prototype testers | 5 |
| Actual paid pilot customers | 5 |
| Initial validation revenue | ₦100,000 or locally validated equivalent |

Interview across the target segments, with fashion/cosmetics as the beachhead. Do not introduce the product before understanding current behaviour. Test real payment commitment, not only stated interest.

**Blocking insight:** if fewer than 5 business owners will pay for early access, pause full production work and revisit pricing, segment or positioning.

## 11. Risk register

| Risk | Severity | Mitigation |
|---|---|---|
| Python 3.14 incompatibility with Django/DRF | High | Use Dockerised supported Python version; verify versions before pinning |
| Vite/Node engine mismatch | Medium | Pin Node 20-compatible Vite line |
| Offline sync duplicates or stock conflicts | Critical | UUIDs, idempotency keys, ledger, operation ordering, conflict UI, repeated interrupted-network tests |
| Incorrect profit calculations | Critical | Decimal arithmetic, accounting spec, ten scenario tests |
| Low willingness to pay | High | Pre-sell before full production launch |
| Cross-business data leakage | Critical | Business-scoped queries and permission tests on every endpoint |
| Support burden from non-technical users | High | Onboarding guide, short video, pilot observation |
| Feature creep | Medium | Sequence delivery without removing master-prompt scope |
| Hosting cost before validation | Medium | Keep production local/staging until pilot evidence exists |
| Scope drift from plan deviations | High | Use section 5 decision log; any change requires explicit approval |
| Legal/privacy gaps at launch | High | Include legal and privacy readiness in Phase 8 audit and launch checklist |

## 12. Plan completeness check

Before implementation begins, confirm:

- [ ] All 20 core modules remain in scope.
- [ ] All 20 database models remain in scope.
- [ ] Full API surface remains in scope.
- [ ] All Prompt 03 screens are represented.
- [ ] Offline-first remains a locked requirement.
- [ ] All ten financial/inventory test scenarios are represented.
- [ ] All 18 E2E journeys are represented.
- [ ] All 20 final audit items are represented.
- [ ] Auxiliary prompts A-D have trigger points.
- [ ] Governance rules are included.
- [ ] Validation workstream is included.
- [ ] No unresolved conflict exists between plan and master prompt.

## 13. Next action after approval

Execute Prompt 01 and Prompt 02 only:

- Inspect environment.
- Initialise repository and monorepo.
- Create reproducible frontend/backend/database development setup.
- Create foundational documentation and CI skeleton.
- Record offline-first architecture foundations.
- Run verification commands.
- Stop before business modules.

No implementation will begin until this updated plan is approved or explicitly amended.
