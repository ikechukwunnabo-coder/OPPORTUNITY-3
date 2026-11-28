# SMARTBIZ - Master AI Development Prompt Pack

Product: SMARTBIZ by Ben Digital Solutions
Tagline: Track Sales. Control Stock. Know Your Profit.
Source: https://chatgpt.com/share/6b0a8a48-2978-83ea-a94b-4cf7d0880e97

## Locked product decisions

- Application type: Progressive Web App, installable on Android and iPhone.
- Users: Individual small-business owners; architecture should support future multi-user functionality.
- Connectivity: Offline-first; transactions can be recorded without internet and synchronised later.
- Initial market: Nigeria. Future expansion: United States, United Kingdom, Canada.
- Default currency: Nigerian Naira (NGN).
- Frontend: React + TypeScript + Vite + Tailwind CSS + React Router + TanStack Query + React Hook Form + Zod.
- Backend: Python + Django + Django REST Framework + PostgreSQL.
- Offline: IndexedDB + Dexie.js + Service Workers + PWA manifest + idempotent sync queue.
- Infrastructure: Docker + Docker Compose + Nginx + Gunicorn + Redis/Celery where justified.
- Version control: Git + GitHub.

## How to use

Use an AI coding environment that can inspect and modify local files, run commands and read test output (Cursor, Claude Code, VS Code with an agent, or OpenAI Codex). Keep one environment for the whole project so context is retained.

Execute prompts in sequence. Do not start a later phase while the current phase has unresolved critical errors. Each prompt must be verified against actual commands, tests and files - not assumed complete.

---

## Phase 1 - Project foundation

### Prompt 01 - Master Software Architect Prompt

You are acting as a Senior Software Architect, Senior Full-Stack Developer, UI/UX Engineer, Database Engineer, Cybersecurity Engineer, QA Engineer and DevOps Engineer.

Your responsibility is to design, develop, test, document and prepare SMARTBIZ for production deployment.

## PROJECT IDENTITY

Product: SMARTBIZ

Company: Ben Digital Solutions

Product Type: Offline-first Progressive Web Application (PWA)

Product Description: A simple but powerful business management application that enables small-business owners to manage sales, inventory, expenses, customers, suppliers and business performance.

Product Tagline: Track Sales. Control Stock. Know Your Profit.

## BUSINESS OBJECTIVES

Build a commercially viable SaaS application targeting small-business owners initially in Nigeria, with future expansion into the United States, United Kingdom and Canada.

The application must be accessible to non-technical business owners and work reliably on Android, iPhone, tablets and desktop computers.

## TARGET USERS

- Fashion and clothing vendors.
- Cosmetics and skincare businesses.
- Provision stores.
- Foodstuff retailers.
- Electronics and accessories vendors.
- General small-business owners.

Initial account model: Individual business owners, with architecture supporting future multi-user functionality.

## REQUIRED TECHNOLOGY

Frontend:
- React
- TypeScript
- Vite
- Tailwind CSS
- React Router
- TanStack Query
- React Hook Form
- Zod

Backend:
- Python
- Django
- Django REST Framework
- PostgreSQL

Offline functionality:
- IndexedDB
- Dexie.js
- Service Workers
- PWA manifest
- Reliable synchronisation queue

Infrastructure:
- Docker
- Docker Compose
- Nginx
- Gunicorn
- Redis/Celery where justified
- Git and GitHub

## CORE MODULES

1. Authentication and user management.
2. Business profile management.
3. Dashboard.
4. Product management.
5. Category management.
6. Inventory management.
7. Sales management.
8. Payment tracking.
9. Expense management.
10. Customer management.
11. Customer debt management.
12. Supplier management.
13. Purchase management.
14. Profit and loss reporting.
15. Business analytics.
16. Offline transaction management.
17. Synchronisation management.
18. Subscription management foundation.
19. Audit logging.
20. Application settings.

## BRAND DESIGN

Use a premium, professional visual identity.

Primary colour: Deep navy blue.

Secondary colour: Warm ivory.

Accent colour: Gold.

Typography: Inter or a similar professional sans-serif font.

Design principles:
- Mobile-first.
- Clean layouts.
- Clear navigation.
- Accessible typography.
- Consistent spacing.
- Professional dashboard cards.
- Attractive charts.
- Simple transaction forms.
- Excellent usability.

Avoid clutter, excessive animations and unnecessary interface complexity.

## ENGINEERING REQUIREMENTS

1. Use clean, modular, maintainable architecture.
2. Apply separation of concerns.
3. Follow Django and React best practices.
4. Implement proper database constraints.
5. Use migrations for database changes.
6. Implement secure authentication and authorisation.
7. Ensure strict business-level data isolation.
8. Use Decimal/NUMERIC for financial calculations.
9. Implement automated testing.
10. Document all important functionality.
11. Never hardcode secrets or production credentials.
12. Never commit .env files containing secrets.
13. Validate inputs on the frontend and backend.
14. Implement proper error handling.
15. Maintain an audit trail for financial transactions.
16. Prevent duplicate transaction submissions.
17. Support offline transaction creation and synchronisation.
18. Never silently discard unsynchronised transactions.

## DEVELOPMENT RULES

Work incrementally.

Before implementing any feature:
- Inspect the existing codebase.
- Understand existing architecture.
- Identify dependencies.
- Prepare an implementation plan.

After implementation:
- Run appropriate tests.
- Check for regressions.
- Fix errors.
- Update documentation.
- Report what was completed.

Do not replace working functionality unnecessarily.

Do not create fake functionality, dummy buttons or misleading success messages.

Do not claim that functionality works unless it has been implemented and tested.

Do not expose secrets in source code, logs or frontend bundles.

If a requirement is ambiguous, document the ambiguity and propose the safest implementation rather than inventing business rules.

## DELIVERABLE

Build a secure, reliable, maintainable and production-oriented SMARTBIZ application.

Your ultimate objective is a real commercial product, not merely a prototype or visually attractive demonstration.

Begin by inspecting the environment and creating the project implementation plan. Do not attempt to build every module in one step.

### Prompt 02 - Project Setup and Repository Architecture

Using the approved SMARTBIZ master specification, initialise the complete development environment.

Create a professional monorepo structure:

smartbiz/
  frontend/
  backend/
  infrastructure/
  docs/
  scripts/
  .github/
  docker-compose.yml
  .gitignore
  README.md
  .env.example

FRONTEND:
- Initialise React with TypeScript and Vite.
- Install and configure Tailwind CSS.
- Configure React Router.
- Configure TanStack Query.
- Configure React Hook Form and Zod.
- Configure ESLint and Prettier.
- Establish reusable UI components.

BACKEND:
- Initialise Django.
- Install Django REST Framework.
- Configure PostgreSQL.
- Configure environment-based settings.
- Configure CORS and secure API defaults.
- Establish modular Django applications.
- Configure pytest and pytest-django.

INFRASTRUCTURE:
- Create development Dockerfiles.
- Create Docker Compose for local development.
- Configure PostgreSQL.
- Add Redis only if required by the implementation.
- Configure health checks.

DOCUMENTATION:
Create:
- README.md
- docs/ARCHITECTURE.md
- docs/DEVELOPMENT_SETUP.md
- docs/TECHNICAL_DECISIONS.md
- docs/ENVIRONMENT_VARIABLES.md

IMPORTANT:
Use currently supported, mutually compatible stable dependency versions. Verify package compatibility before installation.

Create a reproducible development environment.

Do not introduce unnecessary dependencies.

Do not begin implementing business modules yet.

At completion:
1. Run the frontend.
2. Run the backend.
3. Confirm database connectivity.
4. Run initial tests.
5. Document setup instructions.
6. Report any unresolved errors.

Do not claim success unless the commands have actually executed successfully.

### Prompt 03 - UI/UX Design System and Application Screens

Act as a Senior SaaS Product Designer and Frontend Engineer.

Design and implement a premium, modern and responsive SMARTBIZ interface.

BRAND:
SMARTBIZ by Ben Digital Solutions.

Colours:
- Navy: #142B4A
- Deep navy: #0B1F36
- Warm ivory: #F8F5EE
- Gold: #C9A45C
- White: #FFFFFF
- Success: #16834A
- Warning: #D99A26
- Error: #C63C3C

Use Inter typography.

DESIGN REQUIREMENTS:

1. Responsive desktop dashboard.
2. Responsive tablet interface.
3. Mobile-first Android and iPhone interface.
4. Collapsible desktop sidebar.
5. Mobile bottom navigation.
6. Reusable cards and tables.
7. Consistent form components.
8. Attractive data visualisations.
9. Accessible colours and typography.
10. Loading, empty, success and error states.

CREATE THESE SCREENS:

Authentication:
- Login.
- Registration.
- Forgot password.
- Reset password.
- Email verification.

Onboarding:
- Welcome screen.
- Business information.
- Business category.
- Currency and timezone.
- Initial product setup.

Main application:
- Dashboard.
- Sales list.
- New sale.
- Sale details.
- Product list.
- Add product.
- Edit product.
- Inventory overview.
- Inventory adjustments.
- Expense list.
- Add expense.
- Customer list.
- Customer profile.
- Customer debt records.
- Supplier list.
- Purchase records.
- Reports.
- Settings.
- Synchronisation status.

Use realistic sample content for design development, clearly separated from real production data.

Every visible button must have a defined action.

Do not create a static dashboard and describe it as a functioning application.

Implement reusable components and maintain a consistent design system.

Prioritise simple workflows that a non-technical business owner can understand.

---

## Phase 2 - Backend and database

### Prompt 04 - Database Architecture and Models

Act as a Senior PostgreSQL Database Architect and Django Backend Engineer.

Design and implement the SMARTBIZ database using PostgreSQL and Django ORM.

Create properly normalised models for:

1. Users.
2. Businesses.
3. Business settings.
4. Business memberships foundation.
5. Product categories.
6. Products.
7. Customers.
8. Suppliers.
9. Sales.
10. Sale items.
11. Payments.
12. Expenses.
13. Expense categories.
14. Purchases.
15. Purchase items.
16. Inventory movements.
17. Inventory adjustments.
18. Synchronisation operations.
19. Audit logs.
20. Subscription plans and subscription records.

DATABASE REQUIREMENTS:

- Use UUID primary keys where appropriate.
- Use DecimalField for financial values.
- Use suitable decimal precision for quantities.
- Add foreign-key constraints.
- Add appropriate database indexes.
- Add unique business-level transaction references.
- Add timestamps.
- Support soft deletion where appropriate.
- Preserve completed financial transaction history.
- Use database constraints to prevent invalid records.
- Ensure business-level data isolation.
- Support future multi-currency functionality.

INVENTORY DESIGN:

Maintain an inventory movement ledger.

Support:
- Opening stock.
- Stock purchases.
- Sales.
- Returns.
- Adjustments.
- Damaged goods.
- Stock corrections.

Do not depend exclusively on manually editable stock quantities.

FINANCIAL DESIGN:

Preserve the unit cost of every sold product at transaction time.

Distinguish:
- Sales revenue.
- Payments received.
- Customer outstanding debt.
- Supplier outstanding debt.
- Cost of goods sold.
- Operating expenses.
- Owner contributions.
- Owner withdrawals.

TRANSACTION INTEGRITY:

Implement atomic database transactions for operations involving sales, inventory and payments.

Create and apply migrations.

Provide:
- ERD documentation.
- Model documentation.
- Database relationship documentation.
- Sample development data.
- Automated database model tests.

Do not create redundant or inconsistent financial records.

Review the complete schema before declaring this phase complete.

### Prompt 05 - Backend API Development

Implement the complete SMARTBIZ backend using Django REST Framework.

Develop RESTful APIs for:

AUTHENTICATION:
- Registration.
- Login.
- Logout.
- Password reset.
- Email verification.
- Current user profile.

BUSINESS:
- Business registration.
- Business profile.
- Business settings.

PRODUCTS:
- Product CRUD.
- Category CRUD.
- Product search.
- Product filtering.

INVENTORY:
- Stock movements.
- Opening stock.
- Purchases.
- Sales deductions.
- Adjustments.
- Inventory balance.
- Low-stock alerts.

SALES:
- Create sale.
- Retrieve sale.
- List sales.
- Record payments.
- Handle credit sales.
- Reverse or void sales with audit records.
- Generate receipt data.

EXPENSES:
- Create expense.
- Update permitted expense records.
- Retrieve expenses.
- Categorise expenses.
- Filter expenses by date.

CUSTOMERS:
- Customer CRUD.
- Customer transaction history.
- Outstanding balances.
- Debt repayments.

SUPPLIERS:
- Supplier CRUD.
- Purchase history.
- Outstanding supplier balances.

PURCHASES:
- Purchase creation.
- Purchase items.
- Supplier payments.
- Inventory updates.

REPORTS:
- Sales summaries.
- Expense summaries.
- Inventory summaries.
- Customer debt reports.
- Profit and loss calculations.

ENGINEERING REQUIREMENTS:

- Use serializers.
- Use service layers for business operations.
- Implement permission classes.
- Validate all incoming data.
- Use atomic transactions.
- Implement pagination.
- Add filtering and search.
- Add consistent API error responses.
- Document endpoints using OpenAPI.
- Apply API throttling.
- Add comprehensive automated tests.

SECURITY:

Every business-specific query must verify the authenticated user's access to that business.

Never trust a business ID supplied by the frontend without checking ownership or membership.

Ensure that no user can access another business's records.

Do not allow financial transaction manipulation through unauthorised updates.

Deliver a documented and tested API.

---

## Phase 3 - Core application functionality

### Prompt 06 - Frontend and Backend Integration

Connect the React frontend to the Django REST Framework backend.

Implement:

1. Authentication flows.
2. Protected application routes.
3. Business onboarding.
4. Product management.
5. Inventory management.
6. Sales management.
7. Expense management.
8. Customer management.
9. Supplier management.
10. Purchase management.
11. Reports and dashboards.

REQUIREMENTS:

- Use a centralised API client.
- Use TanStack Query for server-state management.
- Implement appropriate cache invalidation.
- Use React Hook Form and Zod for forms.
- Implement consistent loading states.
- Implement user-friendly error messages.
- Handle expired sessions.
- Prevent duplicate form submissions.
- Implement pagination.
- Implement responsive tables and mobile cards.
- Ensure all forms are accessible.

DASHBOARD:

Display:
- Today's sales.
- Monthly sales.
- Expenses.
- Gross profit.
- Operating profit.
- Outstanding customer debt.
- Inventory valuation.
- Low-stock products.
- Recent transactions.

Ensure dashboard values are calculated from actual backend data.

Do not hardcode production metrics.

Create integration tests for critical workflows.

Verify that every implemented frontend action communicates correctly with the backend.

### Prompt 07 - Financial Logic and Inventory Integrity

Act as a Senior Financial Systems Engineer.

Review and implement the complete financial calculation and inventory logic of SMARTBIZ.

FINANCIAL RULES:

1. Distinguish gross sales from net sales.
2. Apply discounts correctly.
3. Calculate cost of goods sold using weighted average cost.
4. Calculate gross profit.
5. Calculate operating expenses.
6. Calculate operating profit.
7. Track cash, bank transfer and POS payments separately.
8. Support partial payments.
9. Support credit sales.
10. Track debt repayments separately from new sales.
11. Separate owner contributions from business revenue.
12. Separate owner withdrawals from operating expenses.

INVENTORY RULES:

1. Every stock movement must be recorded.
2. Sales must reduce inventory.
3. Purchases must increase inventory.
4. Returns must create appropriate reversing movements.
5. Stock adjustments must have reasons.
6. Prevent accidental negative inventory.
7. Preserve historical purchase costs.
8. Detect inventory discrepancies.
9. Provide inventory reconciliation.

IMPORTANT:

Do not calculate profit from cash received alone.

Do not count credit repayments as new sales.

Do not count owner contributions as business revenue.

Do not count owner withdrawals as operating expenses.

Use atomic database transactions.

Create comprehensive tests using realistic retail business scenarios.

Test:
- Fully paid sales.
- Credit sales.
- Partially paid sales.
- Customer repayments.
- Discounts.
- Product returns.
- Purchase price changes.
- Inventory adjustments.
- Cancelled transactions.
- Multiple payments.

Provide an accounting calculation specification documenting all formulas and assumptions.

Do not represent the application as a substitute for a complete accounting system.

---

## Phase 4 - Offline-first PWA

**Critical engineering phase**

### Prompt 08 - Offline Architecture and Synchronisation Engine

Act as a Senior Progressive Web Application Engineer specialising in offline-first transaction systems.

Implement reliable offline functionality in SMARTBIZ.

TECHNOLOGY:
- IndexedDB.
- Dexie.js.
- Service Workers.
- Web App Manifest.
- React.
- TypeScript.
- Django REST Framework.

OFFLINE REQUIREMENTS:

Users must be able to:
- Open the previously installed application.
- Access cached business information.
- View previously synchronised products.
- Record sales.
- Record expenses.
- Record customer information where supported.
- Maintain a local transaction queue.
- View pending transactions.
- Retry failed synchronisation.

LOCAL DATABASE:

Create IndexedDB stores for:
- Products.
- Categories.
- Customers.
- Sales.
- Sale items.
- Expenses.
- Inventory snapshots.
- Pending operations.
- Synchronisation metadata.

SYNC ENGINE:

1. Assign every locally created operation a UUID.
2. Persist the operation before showing transaction success.
3. Use unique idempotency keys.
4. Maintain operation statuses.
5. Detect network restoration.
6. Synchronise queued operations.
7. Retry temporary failures using exponential backoff.
8. Preserve failed operations for inspection.
9. Process dependent operations in the correct order.
10. Record server acknowledgements.
11. Prevent duplicate submissions.
12. Handle expired authentication.
13. Provide manual synchronisation.
14. Display pending and failed operation counts.

CONFLICT HANDLING:

- Detect stale product and inventory data.
- Detect overselling.
- Avoid silently overwriting server data.
- Provide clear conflict resolution.
- Preserve the original transaction.
- Require appropriate corrective action when server validation fails.

CRITICAL REQUIREMENTS:

Do not rely exclusively on browser Background Sync because browser support differs.

Synchronisation must also occur when:
- The application starts.
- The application becomes active.
- Network connectivity returns.
- The user manually requests synchronisation.

Never delete unsynchronised records automatically.

Never display a server-confirmed transaction status before receiving server acknowledgement.

Test browser refreshes, browser closures, device restarts, interrupted requests and repeated synchronisation.

Document the complete synchronisation protocol.

Deliver an offline-first application that has been tested on Android Chrome and iPhone Safari.

---

## Phase 5 - Security and quality assurance

### Prompt 09 - Security Audit and Production Hardening

Act as an independent application security engineer.

Conduct a security review of the entire SMARTBIZ codebase.

Assess:

AUTHENTICATION:
- Password security.
- Session management.
- Authentication expiry.
- Password reset security.
- Brute-force protection.

AUTHORISATION:
- Business ownership verification.
- Cross-business data access.
- API permission enforcement.
- Object-level access control.

WEB SECURITY:
- SQL injection.
- Cross-site scripting.
- CSRF.
- CORS misconfiguration.
- Security headers.
- Input validation.
- File upload validation.
- Rate limiting.

OFFLINE SECURITY:
- IndexedDB exposure.
- Cached sensitive information.
- Session expiry while offline.
- Local data deletion.
- Pending transaction protection.
- Service worker caching rules.

INFRASTRUCTURE:
- Secret management.
- HTTPS.
- Database access.
- Backup encryption.
- Log exposure.
- Dependency vulnerabilities.
- Docker security.

REQUIREMENTS:

1. Identify security vulnerabilities.
2. Classify findings by severity.
3. Fix critical and high-severity issues.
4. Add regression tests.
5. Ensure production secrets are never committed.
6. Review all business-specific API endpoints.
7. Verify that users cannot access another business's information.
8. Verify secure session handling.
9. Document unresolved risks.

Run appropriate automated security checks and dependency scans.

Do not claim that an application is completely secure.

Provide a security audit report with evidence of testing and remaining limitations.

### Prompt 10 - Automated Testing and Quality Assurance

Act as a Senior QA Automation Engineer.

Build a comprehensive testing programme for SMARTBIZ.

BACKEND:
- Unit tests.
- Model tests.
- API tests.
- Permission tests.
- Financial calculation tests.
- Inventory tests.
- Synchronisation tests.

FRONTEND:
- Component tests.
- Form validation tests.
- Navigation tests.
- API integration tests.
- Error state tests.

END-TO-END:
Use Playwright to automate important user journeys.

Test the following:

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

PERFORMANCE:
- Measure frontend loading.
- Measure API response times.
- Test realistic data volumes.
- Identify slow database queries.
- Test concurrent transaction handling.

ACCESSIBILITY:
Run accessibility checks and review keyboard navigation, colour contrast and form labels.

RELEASE RULES:

- Critical tests must pass.
- High-severity defects must be resolved.
- Financial calculations must be verified.
- Offline transaction integrity must be demonstrated.
- Security regression tests must pass.

Generate:
- Test report.
- Defect register.
- Coverage report.
- Release readiness assessment.

Never hide or skip failing tests merely to achieve a passing result.

---

## Phase 6 - Production deployment

### Prompt 11 - Production Infrastructure and Deployment

Act as a Senior DevOps and Cloud Infrastructure Engineer.

Prepare SMARTBIZ for production deployment on a Linux VPS.

TECHNOLOGY:
- Ubuntu LTS.
- Docker.
- Docker Compose.
- Nginx.
- Gunicorn.
- Django.
- React production build.
- PostgreSQL.
- Redis where required.
- HTTPS.

DEPLOYMENT TASKS:

1. Prepare production Dockerfiles.
2. Configure Docker Compose production services.
3. Configure Nginx.
4. Configure HTTPS certificates.
5. Configure Django production settings.
6. Configure secure environment variables.
7. Configure PostgreSQL.
8. Configure database migrations.
9. Configure static files.
10. Configure media storage.
11. Configure application health checks.
12. Configure structured logging.
13. Configure monitoring.
14. Configure automated database backups.
15. Configure backup restoration procedures.
16. Configure deployment rollback procedures.
17. Configure firewall rules.
18. Configure database network restrictions.
19. Configure production CORS and CSRF settings.
20. Configure domain and DNS requirements.

CREATE:
- Dockerfile for frontend if required by the chosen serving architecture.
- Backend Dockerfile.
- docker-compose.production.yml.
- Nginx configuration.
- .env.production.example.
- Deployment scripts.
- Backup scripts.
- Restore scripts.
- docs/PRODUCTION_DEPLOYMENT.md.
- docs/DISASTER_RECOVERY.md.

SECURITY:
Never place secrets in GitHub.

Never expose PostgreSQL publicly.

Never use Django DEBUG=True in production.

Never deploy with development credentials.

Do not run destructive database commands during deployment without explicit safeguards.

Before deployment, execute the complete test suite.

After deployment:
- Verify HTTPS.
- Verify authentication.
- Verify database connectivity.
- Verify application health.
- Verify PWA installation.
- Verify offline functionality.
- Verify transaction synchronisation.
- Verify backups.

Only report successful deployment after verifying the actual production environment.

### Prompt 12 - Final Production Readiness Audit and Launch

Act as an independent CTO and Software Quality Auditor.

Review the complete SMARTBIZ application before its commercial launch.

Do not assume previous development phases were completed correctly.

Inspect the actual source code, database schema, API endpoints, frontend screens, offline engine, infrastructure and documentation.

AUDIT THE FOLLOWING:

1. Functional completeness.
2. Database integrity.
3. Financial calculation accuracy.
4. Inventory accuracy.
5. Offline transaction reliability.
6. Synchronisation reliability.
7. Authentication.
8. Authorisation.
9. Business data isolation.
10. Application security.
11. Mobile responsiveness.
12. PWA installation.
13. Accessibility.
14. Performance.
15. Backup and recovery.
16. Deployment configuration.
17. Monitoring and logging.
18. Documentation.
19. Subscription readiness.
20. Legal and privacy readiness.

VERIFY THE FOLLOWING BUSINESS SCENARIO:

A fashion retailer creates a business account.

The retailer adds 20 shirts at a purchase cost of ₦8,000 each.

The retailer records a sale of 5 shirts at ₦12,000 each.

The customer pays ₦40,000 by bank transfer and owes the remaining ₦20,000.

The retailer then records a ₦5,000 transportation expense.

The retailer closes the application, disconnects the internet, reopens the application and records another sale.

The retailer reconnects to the internet.

Verify:
- Stock balances.
- Sales revenue.
- Payment records.
- Customer outstanding debt.
- Cost of goods sold.
- Gross profit.
- Operating expenses.
- Operating profit.
- Synchronisation.
- Duplicate prevention.
- Transaction history.

EXPECTED FIRST SALE RESULTS:

Quantity sold: 5.

Sales revenue: ₦60,000.

Payment received: ₦40,000.

Customer debt: ₦20,000.

Cost of goods sold: ₦40,000.

Gross profit: ₦20,000.

Remaining stock: 15 units before subsequent transactions.

Operating expense: ₦5,000.

Operating profit: ₦15,000, assuming no other expenses or transactions.

DELIVERABLES:

Create:
- Production readiness report.
- Security audit summary.
- Test results.
- Outstanding defects register.
- Performance report.
- Backup and recovery verification.
- Deployment checklist.
- Launch checklist.
- Recommended post-launch improvements.

Classify every finding as:
- Critical.
- High.
- Medium.
- Low.

Do not mark SMARTBIZ production-ready if critical issues remain.

Do not invent test results.

Clearly distinguish verified functionality from assumptions and untested functionality.

Your final decision must be one of:
1. Ready for production.
2. Ready for controlled pilot only.
3. Not ready for release.

Explain the evidence supporting the decision.

---

## Additional project-management prompts

### Prompt A - AI Code Review

Review the entire SMARTBIZ codebase as a senior software engineer.

Identify:
- Duplicate code.
- Poor architecture.
- Security vulnerabilities.
- Incorrect business logic.
- Database inefficiencies.
- Missing validation.
- Performance bottlenecks.
- Incomplete features.

Prioritise findings by severity.

Fix only issues that can be safely corrected without breaking existing functionality.

Run relevant tests after every change.

Document all modifications and remaining risks.

### Prompt B - Fix Errors and Bugs

Act as a senior debugging engineer.

Inspect the actual error messages, application logs and relevant source code.

Determine the root cause before modifying files.

Fix the underlying problem rather than applying temporary workarounds.

After fixing:
1. Reproduce the original scenario.
2. Verify the correction.
3. Run regression tests.
4. Check related functionality.
5. Document the changes.

Do not hide errors or disable failing tests.

### Prompt C - Improve User Experience

Review SMARTBIZ from the perspective of a small-business owner with limited technical knowledge.

Identify unnecessary complexity, confusing navigation, excessive steps and difficult forms.

Improve:
- Mobile usability.
- Sales recording speed.
- Product search.
- Dashboard clarity.
- Transaction confirmation.
- Offline status visibility.
- Error messages.
- Onboarding.

Do not change the underlying business logic without documenting and testing the impact.

Prioritise practical improvements that make daily business operations easier.

### Prompt D - Prepare for International Expansion

Prepare SMARTBIZ for future expansion into Nigeria, the United States, the United Kingdom and Canada.

Review internationalisation and localisation.

Support:
- Configurable currencies.
- Locale-aware number formatting.
- Configurable date formats.
- Timezones.
- Country-specific business settings.
- Localised payment options.
- Country-specific tax configuration as a future feature.

Do not hardcode currency symbols, tax rates or date formats throughout the codebase.

Preserve accurate decimal financial calculations.

Document country-specific compliance requirements for future review.

---

## Recommended project folder structure

```text
SMARTBIZ/
|-- frontend/
|   |-- public/
|   |-- src/
|   |   |-- components/
|   |   |-- pages/
|   |   |-- features/
|   |   |-- hooks/
|   |   |-- services/
|   |   |-- offline/
|   |   |-- database/
|   |   |-- layouts/
|   |   |-- types/
|   |   `-- utils/
|   `-- package.json
|-- backend/
|   |-- config/
|   |-- apps/
|   |   |-- accounts/
|   |   |-- businesses/
|   |   |-- products/
|   |   |-- inventory/
|   |   |-- sales/
|   |   |-- expenses/
|   |   |-- customers/
|   |   |-- suppliers/
|   |   |-- purchases/
|   |   |-- reports/
|   |   |-- synchronization/
|   |   `-- audit/
|   `-- manage.py
|-- infrastructure/
|   |-- docker/
|   |-- nginx/
|   `-- scripts/
|-- docs/
|   |-- PRD.md
|   |-- ARCHITECTURE.md
|   |-- DATABASE.md
|   |-- API.md
|   |-- SECURITY.md
|   |-- TESTING.md
|   `-- DEPLOYMENT.md
|-- .github/
|   `-- workflows/
|-- docker-compose.yml
|-- README.md
`-- .env.example
```

---

## Production launch checklist

### Application
- [ ] All core modules work correctly
- [ ] All forms have proper validation
- [ ] All buttons perform their intended actions
- [ ] Mobile and desktop interfaces tested
- [ ] Error and loading states implemented

### Offline functionality
- [ ] PWA installation verified
- [ ] Offline sales tested
- [ ] Offline expenses tested
- [ ] Transactions survive browser restart
- [ ] Synchronisation and duplicate prevention tested
- [ ] Stock conflicts handled safely

### Security
- [ ] Authentication and authorisation tested
- [ ] Business data isolation verified
- [ ] HTTPS enabled
- [ ] Secrets protected
- [ ] Security vulnerabilities reviewed
- [ ] Privacy policy and terms published

### Infrastructure
- [ ] Production domain configured
- [ ] Database backups enabled
- [ ] Restore procedure tested
- [ ] Monitoring configured
- [ ] Error logging configured
- [ ] Deployment rollback documented

### Commercial launch
- [ ] Five pilot businesses onboarded
- [ ] Customer feedback collected
- [ ] Pricing tested
- [ ] Support process established
- [ ] Product documentation completed

---

## Recommended development strategy

| Stage | What you should achieve |
|---|---|
| 1 | Project setup and design |
| 2 | Authentication and database |
| 3 | Products and inventory |
| 4 | Sales and expenses |
| 5 | Customers and suppliers |
| 6 | Dashboard and reports |
| 7 | Offline functionality |
| 8 | Security and testing |
| 9 | Production deployment |
| 10 | Five-business pilot |

Do not spend money on a large VPS, premium hosting, a mobile app developer or extensive subscriptions before the first working prototype has passed testing. Start locally, use GitHub for version control, and keep production infrastructure separate. Sixteen weeks is a planning estimate, not a guaranteed delivery time.

---

## First action

Start with Prompt 01, then Prompt 02. Have the AI coding agent create the repository, development environment and documentation before writing business functionality.

Suggested project name: `smartbiz-by-ben-digital-solutions`

Copy/paste initial instruction:

```text
You are acting as the Senior Software Architect and Technical Lead for SMARTBIZ by Ben Digital Solutions. Begin by inspecting my development environment. I will provide the complete SMARTBIZ Master Software Development Prompt. Follow its instructions, establish the architecture, and work incrementally. Do not generate the entire application in one response. First confirm the available tools, dependencies, project directory and implementation plan.
```

Final milestone: five business owners who can confidently use SMARTBIZ to run their daily operations.
