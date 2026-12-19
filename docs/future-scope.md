# Master engineering and architecture backlog

Baseline: PR #22 merged on main; PR #23 execution refactoring passed all checks at task commit 6250ad2 and was open when this backlog was recorded. This is the canonical actionable backlog, not an implementation or production-release commitment. Priorities and owner roles below are proposed; assign named owners and approve each task before starting.

## Current delivery priority — UI-first

Owner direction (2026-12-14 JST): prioritize frontend architecture, UI behavior, customization, performance, maintainability, accessibility and resilience to backend failures. Backend implementation/redesign and localization are deferred until explicitly requested; retain their historical tasks for later phases, not as immediate recommendations. Keep already implemented features and existing non-localization PRs. Do not bypass existing security, validation or committed-navigation guards. Refer to the [UI-first governance guide](reference/architecture-governance.md#architecture-governance) for the active audit scope.

## How to maintain this backlog

- [ ] means open, including partially implemented work requiring further evidence; [x] means accepted for the stated scope only.
- Keep stable task IDs in PR descriptions. Record status, evidence link/commit, remaining limitations and completion date in the task when it changes. Do not mark complete merely because a principle is documented or a PR is opened.
- Priorities: P0 = immediate or production blocker in its phase; P1 = important before scaling; P2 = improvement after baseline. Follow dependencies, not priority alone.
- For material architecture changes use the existing ADR process. Use small task branches, full CI and review. Keep this backlog authoritative instead of creating duplicate task lists in other documents.
- Preserve no runtime business caching, no business data in browser storage, mandatory START, native DI, stateless services and framework/workspace ownership. Both classes and functions remain permitted.

## A. Immediate verification and architecture baseline

| ID | Task | Priority | Suggested owner | Acceptance criteria |
| --- | --- | --- | --- | --- |
| [x] ARCH-01 | Integrate hybrid architecture and governance | P0 | Platform / workspace | PR #27, #28 and #33 merged; comparative UI performance remains open. |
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
| [ ] OPS-09 | Production persisted workflow resume | P1 | Workspace / backend | Demo implements opaque workflow ID, authorized read, committed model/position, START restoration and refresh. Production Cosmos DB adapter, application-list discovery, expiry/retention, incomplete draft persistence (coordinate UI-02) and full integrated verification remain open. See ADR-031. |
| [ ] OPS-01 | Structured observability | P1 | Platform / DevOps | Correlated sanitized logs, metrics and distributed traces; no customer payloads or credentials in telemetry. |
| [ ] OPS-02 | Health, readiness and failure recovery | P1 | Backend / DevOps | Dependency health and readiness, recovery/failure drills, timeouts and degraded paths; circuit breakers only if justified. |
| [ ] OPS-03 | Load, memory and fault-isolation verification | P0 | Platform / DevOps | Representative tenant and product workload, concurrent requests, memory stabilization, p95/p99 latency, overload and noisy-neighbor tests; evaluate deployment-wide admission if needed. Depends on ARCH-03 and production topology. |
| [ ] OPS-04 | Define SLOs and capacity | P0 | Business / DevOps | Approved availability, latency and throughput targets, workload assumptions, capacity and alert thresholds derived from evidence. |
| [ ] OPS-05 | Accessibility and physical iPad acceptance | P1 | UX / QA | Applicable WCAG audit, keyboard and focus, screen reader, touch targets, responsive layouts and actual iPad process tests. |
| [ ] OPS-06 | Visual regression and branding | P1 | UX / QA | Approved screenshot baselines across representative tenants, products, templates and breakpoints; main-company chrome and tenant controls verified. |
| [ ] OPS-07 | Complete English/Japanese localization | P1 | Workspace / UX | All relevant messages, labels, dates, currencies and validation text translated and reviewed; long-text layouts tested. |
| [ ] OPS-08 | Release, rollback and disaster recovery | P0 | DevOps / backend | Reproducible artifacts, environment promotion, migrations/rollback, backup/restore drills and approved recovery objectives. Depends on ENG-01/12 and PROD-03. |

## E. Scale-out acceptance before implementing the full catalogue

| ID | Task | Priority | Suggested owner | Acceptance criteria |
| --- | --- | --- | --- | --- |
| [ ] SCALE-01 | Representative screen/product/tenant extension exercise | P1 | Workspace / platform | Implement a representative new screen, product and tenant in a test/task branch; measure authored files touched, framework changes, developer effort and regression impact; avoid multiplying full screen definitions. |
| [ ] SCALE-02 | Developer onboarding and ownership handoff | P1 | Team leads | New developer can trace a request, extend configuration and add a screen from current docs; ownership, review paths and conventions accepted. |
| [ ] SCALE-03 | Production acceptance review | P0 | All owners | Approved business, security, persistence, delivery, UX and SLO evidence; all relevant blockers closed or explicitly accepted by responsible owners. Passing demo CI alone is insufficient. |

## F. Remaining UI framework capabilities

Use the existing screen, model, action, configuration and workflow ownership boundaries. These are open backlog items, not approved runtime designs. Production service contracts remain separate from UI capability verification.

| ID | Task | Priority | Suggested owner | Acceptance criteria |
| --- | --- | --- | --- | --- |
| [x] UI-01 | Typed component event configuration | P1 | Platform / workspace | Support explicit, typed screen-owned bindings for applicable component events (change, blur, focus and click) with validated payloads, existing action coordination and cancellation. Preserve ordinary React handlers, registered component capabilities and required validation. Demonstrate multiple dependent-field updates and a cancellable API-triggered event without adding an unrestricted event bus or action registry. Merged PR #67 on 2026-12-18; PR CI 50230419425, architecture governance 50230419468 and PR policy 50230419431 / 50230618789 passed. [ADR-034](decisions/ADR-034.md). A101 copy and Life reset integrated; cancellable lookup verified in fixture. Production event integrations remain subject to business requirements. |
| [ ] UI-02 | Save and Save and Exit | P1 | Workspace / backend | Provide explicit save actions independent of NEXT/BACK, supporting authorized incomplete draft persistence without bypassing mandatory final validation. SAVE keeps the current screen; SAVE_AND_EXIT leaves only after a matching committed acknowledgement. Retain the current workflow ID, version and model, handle failures and uncertain writes, and verify resume, dirty-state handling and tenant isolation. Do not store business data in browser storage. UI fixtures may use injected services; coordinate the approved production draft contract with OPS-09 and PROD-04. |
| [ ] UI-03 | Authorized direct workflow screen entry | P2 | Workspace / backend | Support entry to an explicitly requested eligible screen within an existing workflow, with scope/user authorization and authoritative workflow-state and transition eligibility checks before displaying it. Reject unknown, inaccessible or ineligible destinations without exposing data; restore the committed model, version and receipt as applicable and run START. Preserve resume by workflow ID and committed navigation; do not allow arbitrary screen IDs to bypass required steps. |
| [ ] UI-04 | Configuration schema and screen-view compatibility | P2 | Platform / workspace | Define explicit compatibility expectations for configuration schema and resolved screen-view formats, validate supported versions and fail safely on unsupported combinations. Test compatible changes, incompatible inputs and coordinated deployment/rollback; record migration guidance where required. Retain the current V1 labels until an approved change, existing type/schema guards, immutable definitions and stateless resolution. No runtime configuration server or refresh cache required. |
| [x] UI-05 | Complete cross-field model synchronization verification | P1 | Platform / workspace / QA | Merged PR #65 on 2026-12-18; PR CI 50209637821, architecture governance 50209637819 and PR policy 50209637833 passed. Covers typed updates within the mounted form, independent instances, validated response mapping, dirty/no-op handling and committed progression. Production rules and performance remain separate. |
| [ ] UI-06 | Configurable component appearance and responsive layout | P1 | Platform / workspace | Extend existing typed component presentation with reusable direction (horizontal/vertical radio options), gap/spacing, alignment, column span, control size and semantic color/variant as applicable. Preserve columns, wide and order; use responsive stacking on narrow screens, accessible labels, keyboard/focus and required field behavior. Define defaults in the owning screen's components/common.ts or components/<product>.ts, scope overrides in overrides/<scope>.ts or shared section variants, and live overrides in rules/presentation. Implement generic MUI mappings in the design system and ConfiguredFormTree, retain brand/theme tokens and component-owned resolved presentation without adding a CSS folder, raw CSS payload or extra top-level configuration map. Demonstrate A101 Life currency radio options side by side versus vertical for a scoped variant, and currency/exchange-rate field placement with responsive tests and scope-isolation regressions. No backend change. |

## G. Multi-tenant scale restructure (ADR-040)

Owner direction (2026-12-19): restructure for about 50 screens, 4 tenants, 20 sub-tenants and 10 products so that each difference is authored once, at the level it belongs to, and the common case needs no code. STRUCT-01 to STRUCT-05 are implemented together in one PR at the owner's request (2026-12-19); behaviour is unchanged and the checks are green locally. Exact-revision CI and owner review are still required. See [ADR-040](decisions/ADR-040.md#delivery-series).

| ID | Task | Priority | Suggested owner | Acceptance criteria |
| --- | --- | --- | --- | --- |
| [ ] STRUCT-01 | Folder structure, moves and two import aliases | P1 | Platform / workspace | `workspace/` becomes `app/`, backend moves to `backend/`, framework libraries are flat with unique names, products and tenants each own one folder, Delta sub-tenants are one file, screens are grouped by business area, and only `#framework/*` and `#app/*` aliases remain. Generated artifacts unchanged; all checks green. [ADR-040](decisions/ADR-040.md). Implemented on task branch, pending review. |
| [ ] STRUCT-02 | Processes as data with variants | P1 | Workspace / backend | The A101 → A102 → A103 steps are declared once in the process definition and exported to the backend through the generated properties; process variants can insert, skip or replace a step for a product, tenant or combination. Existing flow unchanged; server still authorizes every destination. Depends on STRUCT-01. Implemented on task branch with `replace` only ([ADR-042](decisions/ADR-042.md)); insert and skip moved to STRUCT-10. |
| [ ] STRUCT-03 | Shared sections with variants and file-name scopes | P1 | Workspace / platform | `app/sections/<id>/` with `variants/<scope>.ts`; screen overrides in `overrides/<scope>.ts` where the file name is the scope (`life`, `delta`, `delta-12.life`, group names); product and tenant groups; generator-kept lazy loader index with a parity check. Supersedes the relevant part of ADR-012. Same 360 resolved scopes and backend export. Depends on STRUCT-01. Implemented on task branch ([ADR-041](decisions/ADR-041.md)); resolved output byte-identical. |
| [ ] STRUCT-04 | Menu from screen metadata and one page route | P1 | Workspace | Screens declare menu label, order and permission; the shell builds navigation from them; one authorized catch-all page route renders any registered screen while keeping per-page authorization. Supersedes the relevant part of ADR-016. URLs unchanged. Depends on STRUCT-03. Implemented on task branch ([ADR-043](decisions/ADR-043.md)). |
| [ ] STRUCT-05 | Generators and configuration report | P2 | Platform / workspace | `generate:screen`, `generate:product`, `generate:tenant` produce compiling, registered stubs; `config-report <tenant> <product>` prints the effective screens, sections, process and overrides. Depends on STRUCT-02–04. Implemented on task branch as `pnpm config:report` ([ADR-044](decisions/ADR-044.md)). |
| [ ] STRUCT-06 | Tests next to their code | P2 | QA / workspace | Move unit and component tests beside the module they cover; keep only end-to-end and performance suites central. Update Vitest/Node include globs and documentation. Not started by owner decision (2026-12-19). |
| [ ] STRUCT-07 | One-page add-a-screen guide | P2 | Workspace | A single guide with a worked A106 example from generator to route, menu, spec and tests, after STRUCT-05. Not started by owner decision (2026-12-19). |
| [ ] STRUCT-08 | Fuller themes and design-system login/select pages | P2 | Platform / workspace | Extend tenant themes beyond primary colour and radius, and move the login and select pages onto the design system. Responsive form layout itself is UI-06. Not started by owner decision (2026-12-19). |
| [ ] STRUCT-09 | Lighter PR checklist for small changes | P2 | Repository owner | Define a reduced documentation and evidence checklist for small, low-risk changes while keeping required CI. Process decision for the owner. Not started by owner decision (2026-12-19). |
| [ ] STRUCT-10 | Process variants that insert or skip a step | P2 | Workspace / backend | Extend process variants beyond `replace` so a product, tenant or combination can add or skip a stage. Needs a workflow state, receipt and server-authorization design first, and backend support for variable stage lists. Follow-up to [ADR-042](decisions/ADR-042.md). |
| [ ] STRUCT-11 | Screen actions choose the next screen | P1 | Workspace / backend | Process screen actions declare ordered `next` lists with named rules over data, tenant and product; scope overrides can replace them; the backend accepts only listed destinations. Same A101 → A102 → A103 screens. Implemented on task branch ([ADR-045](decisions/ADR-045.md)), pending review. |

## Recommended execution order

1. ARCH-01, ARCH-02: finalize the existing baseline and check its UX trade-offs.
2. ARCH-03/04, ENG-01/04/05: collect performance evidence and improve reproducibility/security gates.
3. ARCH-06–10, ENG-03/06–12, SCALE-01/02: strengthen the framework and engineering workflow before expanding the catalogue. With UI-01 and UI-05 merged, implement UI-02 (subject to the draft contract); address UI-03/04 according to demonstrated workflow and compatibility requirements; implement UI-06 before scaling out component layout variants. ARCH-05 is a profiling task, not a mandate to cache schemas.
4. PROD-01 first; then approve identity, persistence, quotation and privacy contracts; implement PROD-02–07 in dependency order.
5. OPS-01–08 and SCALE-03: operational and UX acceptance before production release. Some activities can proceed in parallel where dependencies permit.

## References and scope

[Execution audit](evidence/audits.md#execution-audit) · [Coding standards](06-engineering-governance.md#coding-standards) · [Architecture charter](reference/design-foundations.md#architecture-charter) · [System design methodology](reference/design-foundations.md#system-design-methodology) · [Project status](02-framework-capabilities.md#project-status) · [ADR register](decisions/README.md).

The earlier cleanup roadmap's Phase 2 referred to engineering standards, not the system-design methodology's physical data-model phase. This backlog consolidates both architecture recommendations and deferred engineering/production tasks without changing that methodology. No rewrite or speculative new architecture is proposed.

### Hybrid architecture follow-up (ADR-017)
- [ ] ARCH-17A: Inventory external consumers and obtain explicit approval before retiring the legacy JSON write routes and in-memory direct submission; update OpenAPI and backend tests together.
- [ ] ARCH-17B: Compare like-for-like production-build measurements against the pre-consolidation baseline; evaluate further layout/provider projection and server START placement only with evidence.
- Production resume integration remains OPS-09; dynamic backend branching remains a separate business workflow requirement.

### PR #29 UI-only audit remediation

- Retain GOV-02 mounted exact-operation retry through the existing API, GOV-07 Life-owned presentation, and GOV-11 transition benchmark. Verification pending on the revised PR #29.
- Backend validation, persisted refresh recovery (OPS-09), backend API retirement, and backend branching remain deferred per UI-first owner direction. No backend or OpenAPI change in PR #29. Localization remains deferred; PR #31 server-side customer search was reverted in PR #35.

### Dynamic UI capability backlog (ADR-022)

- Implemented on task branch: scoped UI-only transition selection, skip/repeat/back history, explicit screen entry key, typed action results, latest read cancellation, opt-in dynamic constraints and computed response-derived presentation, typed form response and recognized error mapping, browser dirty warning. Verification pending. Existing RHF field/section trigger/reset/useFieldArray and controlled dialog/table components remain the preferred implementation patterns.
- Use the mocked interaction story to verify dependent field updates, stale result invalidation and local branching without a supporting service. Do not enable real premium/rate actions without approved contracts.
- Still open: production workflow-specific branching with matching committed destinations, nested persisted workflows, route-wide leave guard including browser back, async section refresh/parallel operation conventions beyond independent controllers, API error code integration once real contracts exist, app-wide session/offline handling, repeatable business sections, actual file upload/download/document preview and table editing/async lookup use cases. Add only for concrete screens. Production resume integration remains OPS-09. No backend or localization work in this phase.

### UI capability completion follow-up

Owner direction: reusable UI capabilities may be demonstrated with synthetic, independently tested
fixtures without waiting for production business requirements. Keep existing backend contracts.

- PR #37 extension: same-tab anchor guard on the dirty A101 form, workspace connectivity warning,
  dynamic read-only tightening, pristine-field default helper, repeatable-field and parallel-read fixture.
  Further extension adds nested local history, a registered dynamic composition/template fixture,
  acknowledgement validation and observed-401 session handling. Tests and full CI pending.
  Browser back, programmatic navigation, safe reauthentication with retained drafts, production
  nested/structural integrations and real document services remain open. Reusable document transfer
  with injected services, progress, cancellation and explicit reconciliation has fixture coverage.
- Actual persisted branching remains dependent on a matching committed destination contract.
- Fixture coverage is not production integration. Do not mark the above as complete until verified.

### Current-screen resilience follow-up (ARCH-09)

- Task branch adds bounded START/read waits, scoped action error clearing, explicit field lifecycle policy, registered default eligibility, render failure isolation, A101 busy/focus handling and non-cooperative upload cancellation. Existing backend and committed workflow contracts are unchanged. New CI evidence pending.
- Keep ARCH-05 and OPS-05 open: production-build render profiling and physical iPad/accessibility acceptance have not been measured. Do not introduce caching or claim a speedup without evidence.
