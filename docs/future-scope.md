# Master engineering and architecture backlog

Baseline: PR #27 hybrid consolidation and PR #28 architecture governance merged after CI. The following backlog tracks engineering acceptance and production prerequisites; branch implementation does not imply completion.

## How to maintain this backlog

- [ ] means open, including partially implemented work requiring further evidence; [x] means accepted for the stated scope only.
- Keep stable task IDs in PR descriptions. Record status, evidence link/commit, remaining limitations and completion date in the task when it changes. Do not mark complete merely because a principle is documented or a PR is opened.
- Priorities: P0 = immediate or production blocker in its phase; P1 = important before scaling; P2 = improvement after baseline. Follow dependencies, not priority alone.
- For material architecture changes use the existing ADR process. Use small task branches, full CI and review. Keep this backlog authoritative instead of creating duplicate task lists in other documents.
- Preserve no runtime business caching, no business data in browser storage, mandatory START, native DI, stateless services and framework/workspace ownership. Both classes and functions remain permitted.

## A. Immediate verification and architecture baseline

| ID | Task | Priority | Suggested owner | Acceptance criteria |
| --- | --- | --- | --- | --- |
| [x] ARCH-01 | Integrate hybrid consolidation and governance | P0 | Platform / workspace | PR #27 and #28 merged after full CI; comparative performance remains ARCH-03/17B. |
| [ ] ARCH-02 | Verify page-owned provider UX | P0 | Workspace / QA | Dashboard, Customers and Application navigation tested; menu reset, tenant branding, loading/error behavior, keyboard focus and A101–A103 draft retention accepted. Depends on ARCH-01. |
| [ ] ARCH-03 | Baseline execution and authorization performance | P1 | Platform | Compare PR #22 and PR #23 on equivalent environments: access-call counts, stage timings, browser readiness, TTFB, p95/p99, CPU and memory. No latency claims without measurements. |
| [ ] ARCH-04 | Profile configuration and static index initialization | P1 | Platform | Measure module cold start, applicable-layer merging, allocations and scale with representative screen/product counts; optimize only demonstrated bottlenecks. |
| [ ] ARCH-05 | Profile product UI provider and schema construction | P2 | Workspace | Count host renders/schema construction during realistic interactions and changed snapshot inputs; retain fresh resolution unless a measured issue justifies a lifecycle-safe change. |
| [ ] ARCH-06 | Enforce no-cache and browser-storage rules | P1 | Platform | Existing direct storage lint retained; identify indirect storage and business-cache risks, add focused checks with tests and documented exceptions for static modules and bounded infrastructure. |
| [ ] ARCH-07 | Verify public entry points and immutable state | P1 | Platform | Audit exports and shared definitions, add mutation/ownership tests for remaining gaps; prohibit server-only imports in browser code. Coordinate ENG-08. |
| [ ] ARCH-08 | Strengthen service and access contracts | P1 | Platform / backend | Adapter substitution, authorization rejection, context projection, malformed response, cancellation and failure semantics tested; preserve independent API authorization. |
| [ ] ARCH-09 | Standardize failure and cleanup behavior | P1 | Platform / workspace | Exercise timeout, abort, malformed upstream data, unmount, retryable reads and uncertain writes; release admission resources and avoid stale UI. No automatic write retries. |
| [ ] ARCH-10 | Keep execution documentation aligned | P2 | All owners | Trace URL through START/actions, workflow, service and backend with file/function/input/output references; maintain ADRs, ownership and exact verification evidence. Ongoing. |

## B. Engineering quality before large-scale development

The original cleanup roadmap ENG identifiers are retained; formatting already exists and needs ongoing enforcement, not a new formatter.

| ID | Task | Priority | Suggested owner | Acceptance criteria |
| --- | --- | --- | --- | --- |
| [ ] ENG-01 | Reproducible dependency installation | P0 | Platform / DevOps | Review and commit pnpm-lock.yaml; frozen install in CI and local setup; pinned environment versions and documented dependency update procedure. |
| [x] ENG-02 | Establish formatting baseline | P1 | Platform | Prettier and Java Spotless checks configured; maintain gates in every PR. Baseline verified at PR #23 commit 6250ad2. |
| [ ] ENG-03 | Unused code and dependency detection | P1 | Platform | Evaluate Knip or equivalent; account for Next conventions, Nx, lazy imports, stories and tests; review false positives before enforcement. |
| [ ] ENG-04 | Dependency and vulnerability governance | P0 | Security / DevOps | Define approval, scanning, severity remediation, update cadence and time-limited exceptions. |
| [ ] ENG-05 | Secret scanning | P0 | Security / DevOps | CI/PR secret detection, safe fixture exceptions and remediation process; no real credentials in source. |
| [ ] ENG-06 | Naming and source organization | P1 | Platform / workspace | Consistent files, components, hooks, services, types, IDs, tests and exports; avoid artificial file proliferation. |
| [ ] ENG-07 | Type safety and lint enforcement | P1 | Platform | Preserve strict TypeScript, hook rules and Nx; review unsafe casts, unused variables and import conventions; incremental justified rules. |
| [ ] ENG-08 | Dependency boundaries and cycles | P1 | Platform | Extend existing boundary checks for demonstrated gaps, detect cycles and reverse framework dependencies; public entry point review. |
| [ ] ENG-09 | Testing and coverage standards | P1 | QA / platform | Measure baseline; establish critical-path coverage for tenant isolation, START, workflow, validation, access and dynamic presentation; no arbitrary 100% target. |
| [ ] ENG-10 | Test fixtures and review conventions | P1 | QA / workspace | Deterministic synthetic fixtures, ownership, test budgets and review evidence; diagnose flakes rather than globally relaxing thresholds. |
| [ ] ENG-11 | API compatibility and validation parity | P1 | Backend / platform | Automated OpenAPI breaking-change checks, runtime schema contract tests, frontend/backend policy parity and migration guidance. |
| [ ] ENG-12 | Team delivery governance | P1 | Repository owner / DevOps | Real CODEOWNERS roles, branch rulesets, required checks, reviews, documented release and rollback flow. |

## C. Business and production security prerequisites

Do not choose an identity provider, database or retention policy before the relevant business and infrastructure decisions are approved.

| ID | Task | Priority | Suggested owner | Acceptance criteria |
| --- | --- | --- | --- | --- |
| [ ] PROD-01 | Approve domain model and application lifecycle | P0 | Business / backend | Approved application states, required fields, validation and authoritative ownership; document insurer-approved rules and transaction boundaries. |
| [ ] PROD-02 | Enterprise identity and access | P0 | Security / backend | Approved SSO integration, session expiry/revocation, least privilege, cross-tenant authorization and threat-model tests. Replace demo auth for production. |
| [ ] PROD-03 | Durable persistence and tenant isolation | P0 | Backend / data | Approved logical and physical model, migrations, authoritative storage, transaction consistency, tenant isolation, restart and multi-instance recovery. Depends on PROD-01. |
| [ ] PROD-04 | Idempotency and uncertain-write reconciliation | P0 | Backend / workspace | Durable operation identity, scope/payload binding, atomic commit, duplicate/retry and lost-response tests; approved reconciliation UX. Depends on PROD-01/03. |
| [ ] PROD-05 | Audit trail, data retention and privacy | P0 | Security / business / data | Approved audit events and access, data minimization, retention/deletion, redaction and operational verification. Coordinate PROD-02/03. |
| [ ] PROD-06 | Authoritative quotation and product validation | P0 | Business / backend | Approved exchange-rate, premium and quote contracts, backend rule parity, error semantics and tests. Do not enable demo-only disabled actions prematurely. Depends on PROD-01. |
| [ ] PROD-07 | Production deployment security | P0 | Security / DevOps | TLS, environment secret management, origin/session controls, least privilege, network boundaries and deployment security review. Depends on PROD-02 and ENG-04/05. |

## D. Operational readiness and user experience

| ID | Task | Priority | Suggested owner | Acceptance criteria |
| --- | --- | --- | --- | --- |
| [ ] OPS-09 | Resume persisted workflow after browser refresh | P1 | Workspace / backend | Keep only opaque workflow ID in URL; authorize and retrieve committed data/version/current screen on entry; resolve only that screen and run START; handle missing, expired and unauthorized workflows; verify refresh, browser reopen and lost-response recovery without browser business-data storage. Demo recovery implemented in ADR-019 task branch; verification pending. Production retention/expiry and restore acceptance remain open. |
| [ ] OPS-01 | Structured observability | P1 | Platform / DevOps | Correlated sanitized logs, metrics and distributed traces; no customer payloads or credentials in telemetry. |
| [ ] OPS-02 | Health, readiness and failure recovery | P1 | Backend / DevOps | Dependency health and readiness, recovery/failure drills, timeouts and degraded paths; circuit breakers only if justified. |
| [ ] OPS-03 | Load, memory and fault-isolation verification | P0 | Platform / DevOps | Representative tenant and product workload, concurrent requests, memory stabilization, p95/p99 latency, overload and noisy-neighbor tests; evaluate deployment-wide admission if needed. Depends on ARCH-03 and production topology. |
| [ ] OPS-04 | Define SLOs and capacity | P0 | Business / DevOps | Approved availability, latency and throughput targets, workload assumptions, capacity and alert thresholds derived from evidence. |
| [ ] OPS-05 | Accessibility and physical iPad acceptance | P1 | UX / QA | Applicable WCAG audit, keyboard and focus, screen reader, touch targets, responsive layouts and actual iPad journey tests. |
| [ ] OPS-06 | Visual regression and branding | P1 | UX / QA | Approved screenshot baselines across representative tenants, products, templates and breakpoints; main-company chrome and tenant controls verified. |
| [ ] OPS-07 | Complete English/Japanese localization | P1 | Workspace / UX | All relevant messages, labels, dates, currencies and validation text translated and reviewed; long-text layouts tested. |
| [ ] OPS-08 | Release, rollback and disaster recovery | P0 | DevOps / backend | Reproducible artifacts, environment promotion, migrations/rollback, backup/restore drills and approved recovery objectives. Depends on ENG-01/12 and PROD-03. |

## E. Scale-out acceptance before implementing the full catalogue

| ID | Task | Priority | Suggested owner | Acceptance criteria |
| --- | --- | --- | --- | --- |
| [ ] SCALE-01 | Representative screen/product/tenant extension exercise | P1 | Workspace / platform | Implement a representative new screen, product and tenant in a test/task branch; measure authored files touched, framework changes, developer effort and regression impact; avoid multiplying full screen definitions. |
| [ ] SCALE-02 | Developer onboarding and ownership handoff | P1 | Team leads | New developer can trace a request, extend configuration and add a screen from current docs; ownership, review paths and conventions accepted. |
| [ ] SCALE-03 | Production acceptance review | P0 | All owners | Approved business, security, persistence, delivery, UX and SLO evidence; all relevant blockers closed or explicitly accepted by responsible owners. Passing demo CI alone is insufficient. |

## Recommended execution order

1. ARCH-01, ARCH-02: finalize the existing baseline and check its UX trade-offs.
2. ARCH-03/04, ENG-01/04/05: collect performance evidence and improve reproducibility/security gates.
3. ARCH-06–10, ENG-03/06–12, SCALE-01/02: strengthen the framework and engineering workflow before expanding the catalogue. ARCH-05 is a profiling task, not a mandate to cache schemas.
4. PROD-01 first; then approve identity, persistence, quotation and privacy contracts; implement PROD-02–07 in dependency order.
5. OPS-01–08 and SCALE-03: operational and UX acceptance before production release. Some activities can proceed in parallel where dependencies permit.

## References and scope

[Execution audit](execution-audit.md) · [Coding standards](coding-standards.md) · [Architecture charter](architecture-charter.md) · [System design methodology](system-design-methodology.md) · [Project status](project-status.md) · [ADR register](decisions/README.md).

The earlier cleanup roadmap's Phase 2 referred to engineering standards, not the system-design methodology's physical data-model phase. This backlog consolidates both architecture recommendations and deferred engineering/production tasks without changing that methodology. No rewrite or speculative new architecture is proposed.

### Hybrid architecture follow-up (ADR-017)
- [ ] ARCH-17A: Inventory external consumers and obtain explicit approval before retiring the legacy JSON write routes and in-memory direct submission; update OpenAPI and backend tests together.
- [ ] ARCH-17B: Compare like-for-like production-build measurements against the pre-consolidation baseline; evaluate further layout/provider projection and server START placement only with evidence.
- OPS-09 demo checkpoint recovery implemented on ADR-019 branch; verify E2E, authorization, retention and production acceptance. Dynamic backend branching remains a separate business workflow requirement.

### Governance audit follow-up (GOV-01–16)

- GOV-04/05/06/09: PR #27 merged; screen-owned composers, local form ownership, exhaustive product registry and test-only aggregate resolution.
- GOV-01/02/07/11: ADR-019 task branch implements demo product validation, exact-operation retry and checkpoint recovery, Life-owned reactive presentation and transition smoke benchmarks; full CI pending.
- GOV-03: legacy direct write marked deprecated; consumer inventory and retirement remain ARCH-17A. GOV-08: fixed demo destination integrity retained; no arbitrary branching without approved product/state transition rules.
- GOV-10: measure actual search volume and latency, define pagination/filtering and safe query limits; separate additive API change if justified.
- GOV-12: ENG-01 reviewed lockfile/frozen install; no fake or unreviewed lockfile.
- GOV-13/14/16: reconcile current architecture/performance/backlog text; historical ADR context retained.
- GOV-15: OPS-07 translation inventory and business-approved Japanese terminology, and OPS-05 accessibility/device acceptance. No claim of complete localization or WCAG certification.
