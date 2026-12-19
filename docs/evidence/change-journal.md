# V1 change journal and commit history

**Audience:** maintainers, technical reviewers and auditors. Historical entries describe the changes and verification at the revision to which they refer. They do not establish current CI or production status.

## Detailed chapters

- [V1 change journal](#change-journal)
- [V1 development commit history](#commit-history)

<a name="change-journal"></a>

## V1 change journal

- [ADR-048](../decisions/ADR-048.md): the shared process manager, service and transport contracts no longer use application types. Each process registers itself with `defineProcess` (definition, screens, variants, input stage, permission, rules, moves) in `app/processes/<process>/definition/registration.ts`. The manager, `processService` and `advanceProcess` read only that registration and one portal binding (schema, commit, view). Generic schema factories live in `app/data-access/contracts/process.ts`, and the application schemas are renamed `application*`. `ApplicationWorkflow` stays the application's controller. `compile:config` validates every registered process. Behaviour and generated files are unchanged. Verification: lint (0 errors), typecheck, format, verify:config/config-boundary/cycles/layout/version/docs, test:core 76, vitest 182, generators, architecture review, build, e2e 5 and perf 2 passed locally; backend unchanged, mvn test not re-run.
- [ADR-047](../decisions/ADR-047.md): "journey" is renamed to business process (`app/processes/`, `ApplicationProcess`, backend key `scope.N.process.*`). Server APIs now take a `processId` (`resolveProcessEntry`, `resolveProcessScreen`, `resolveStageChecks`, `advanceProcess`, `processService`), and the write transport moves to `useProcessTransport` with `ProcessRetryNotice`. One action vocabulary (`NEXT`, `BACK`, `SUBMIT`, `DETAILS`) is used across screen events, actions, transport and the backend mock. `screenNextSchema` checks every step response. `next` moves beside the actions, and the browser uses `BrowserScreenConfiguration`. Flow, screens and URLs are unchanged. Verification: lint, typecheck, format, verify:config/config-boundary/cycles/layout/version/docs, test:core 75, vitest 182, mvn test, generators, architecture review, build, e2e 5 and perf 2 passed locally.
- [ADR-046](../decisions/ADR-046.md): frontend review follow-up with no change to flow or UI. Every page load, action and API route now creates one frozen `RequestContext` (with a required request id). Registration NEXT loads its scoped rules once, validates the data, then picks the destination. The `defaultApplicationFlow` copy is removed. Provider values are memoised, and the workflow session exposes stable handles. The composed view no longer repeats the `next` lists. `pnpm verify:cycles` is added to CI, and `AppContext` is readonly. Verification: lint, typecheck, format, verify:config/config-boundary/cycles/layout/version/docs, test:core 75, vitest 181, generators, architecture review, build, e2e 5 and perf 2 passed locally. No render-count or latency comparison was measured.
- Unused-code cleanup (no behavior change): removed the unused `ConditionalComponent` (optional slots use `ConfiguredOrder` optional items), dropped `export` from symbols used only in their own file (`CONFIGURATION_VERSION`, `flowRules`, `WorkflowIcon`, `BrowserApiClient`, `ScreenContent`, `ReviewDesign`, the `lifeDesignSchema` re-export) and removed the unused dev dependencies `@nx/devkit`, `@nx/next` and `@testing-library/user-event`. Found with a knip scan; each hit was checked by hand. Next.js entry files, the k6 script and public exported types were kept.
- [ADR-045](../decisions/ADR-045.md) (STRUCT-11) makes the application flow dynamic without changing screens: A101 NEXT, A102 BACK/SUBMIT and A103 DETAILS declare ordered `next` lists with named rules (`submitted`, `monthlyPayment`, `annualPayment`); scope overrides can replace a list; the workflow picks the destination, the portal server re-checks NEXT, and the backend accepts only destinations on the exported `scope.N.flow.*` lists. Today's flow is unchanged for every scope. Verification evidence is in the PR. Refinement: the browser now receives only the current screen's `next` lists (on the entry and with each step), never the whole journey flow; server checks are unchanged.
- STRUCT-02 to STRUCT-05 (same PR as STRUCT-01, at the owner's request): [ADR-041](../decisions/ADR-041.md) replaces `rules/scope` and hand-kept `rules.server.ts` with `overrides/<scope>.ts` files whose name is the scope, adds shared section variants (`app/sections/agent/variants/delta.ts` replaces two copies of the Delta advisor label) and generated lazy loader indexes; [ADR-042](../decisions/ADR-042.md) makes the application journey data shared with the backend through generated properties (`replace` only; insert and skip are STRUCT-10); [ADR-043](../decisions/ADR-043.md) builds the shell menu from screen `navigation` metadata and serves the three tenant/product pages from one catch-all route with per-screen renderers that keep their own access checks; [ADR-044](../decisions/ADR-044.md) adds `generate:product`, `generate:tenant`, a registering `generate:screen` and `config:report`. The resolved configuration of all 360 eligible screen scopes and all 72 policies was dumped before and after and is byte-identical. Verification evidence is in ADR-040.
- [ADR-040](../decisions/ADR-040.md) (STRUCT-01) reorganises the source tree for about 50 screens, 4 tenants, 20 sub-tenants and 10 products: `workspace/` becomes `app/`, the backend moves to `backend/`, framework libraries are flat with unique names, each product and tenant has one folder, the 32 Delta sub-tenant folders become one `subtenants.ts`, screens are grouped by business area, and 43 aliases become `#framework/*` and `#app/*`. Behaviour and generated artifacts are unchanged. Local checks: 360 screen scopes/72 backend policy scopes with unchanged generated files, 76 client modules in the boundary check, lint (0 errors, same 36 warnings), typecheck, 69 core tests, 178 component/runtime tests, Next build, Storybook build, backend Maven tests, end-to-end (5) and first-render performance (2) suites passed locally. Exact PR CI and owner review remain necessary. STRUCT-02 to STRUCT-09 are tracked in the [master backlog](../future-scope.md#g-multi-tenant-scale-restructure-adr-040).

- [ADR-039](../decisions/ADR-039.md) removes the resolved top-level components map for A101–A105; static presentation travels with its owner. Existing sparse scope rules, dynamic conditions and backend constraints are retained. Local checks: 69 core tests, 178 component/runtime tests, 360 screen scopes/72 backend policy scopes, frontend and configuration type checks and client boundary checks passed. Exact PR CI and owner review remain necessary.

- [ADR-038](../decisions/ADR-038.md) moves application entry selection into the workflow and shares ScreenRenderer across A101–A105. Registration and confirmation share section preparation. All twelve scoped layout IDs remain available.

- Simplified [ADR-037](../decisions/ADR-037.md) delivery. Removed duplicate portal checks and the separate payment prop. Regression tests cover invalid renderer and coverage changes, missing payment, blank receipts and resumed annual payment.

- [ADR-037](../decisions/ADR-037.md) unifies resolved screen descriptors, separates scope and presentation paths, and removes the three screen server projects. Configuration validation covered 360 screen scopes and 72 policy scopes. Core tests passed locally. CI and review remain required.

Material development changes only. Git is the full history; entries below are descriptive milestones, not releases. Add actual evidence and open issues as work progresses.

| Date | Change | References / evidence |
| --- | --- | --- |
| 2026-12-09 | Scoped runtime, request pipeline, tenant hierarchy and performance safeguards | [Architecture](../03-system-design.md#architecture), [historical verification](../../VERIFICATION.md) |
| 2026-12-10 | Tablet registration/confirmation/completion; workspace/framework split and A101–A105 IDs | [Screens](../screens/README.md), [ownership](../reference/screen-configuration.md#workspace-framework) |
| 2026-12-11 | Life design fields, hierarchical component configuration and backend checks | [Life](../products/life.md), [configuration](../reference/ui-catalogue.md#component-configuration); provisional insurer rules |
| 2026-12-11 | Fixed unreleased V1 metadata and multi-team PR/release governance | [Development workflow](../06-engineering-governance.md#development-workflow), [commit history](#commit-history); admin enforcement pending |
| 2026-12-11 | Living documentation index, current-state specifications, ADRs, structural docs check and PR maintenance rule | [Documentation policy](../06-engineering-governance.md#documentation-policy); structural check does not establish production readiness |

| 2026-12-11 | Developer-owned business templates, scoped template inheritance and typed registry; all five screens wired; required slots preserved | [Template contract](../reference/ui-catalogue.md#screen-templates), [ADR-005](../decisions/ADR-005.md); CI and review evidence in PR |

| 2026-12-11 | Typed configuration source, deterministic compiler, indexed lookup, bounded LRU and route-scoped server snapshots | [Typed configuration](../reference/screen-configuration.md#typed-configuration), [ADR-006](../decisions/ADR-006.md); CI evidence in PR |

For future entries include work-item/PR link, changed behavior, affected documentation, decisions or assumptions, actual verification and remaining work.

2026-12-11 — PR #2 refined before merge: direct TypeScript indexes, no application configuration JSON, generated Java properties and minimal identity TypeScript; regression verification in PR checks.

- First-render performance: production browser regression budgets and emitted chunk report; request stage timing; authorized count streaming; deferred workflow screens/registration tabs; intent-only workspace prefetch. See [design and benchmark](../reference/performance.md#first-render-performance).

- Typed screen composition: A101/A102 structural plans resolved server-side; exact component IDs; product-local renderer registries; legacy resolver, renderer and slot code/tests removed. See [screen composition](../reference/screen-configuration.md#screen-composition) and [ADR-007](../decisions/ADR-007.md). CI results and owner review are tracked in the feature PR.

- PR #4 refinement: product compatibility, required sections, renderer maps and validation delegated to product registrations; removed stale ScreenOverride imports and unused legacy overrides after prior CI typecheck identified them. Added product registration and payload-applicability tests. New revision requires fresh CI.

- Generic boundary audit: removed A101 defaults and A-only component-ID format in platform configuration; derived screen composition enumeration from registered definitions, moved section aliases/aside/steps/tab capabilities into workspace registrations, and isolated demo access/seed names in fixtures. Added layout guard and arbitrary-screen regression. Prior PR revision typecheck failed on product policy record cast; addressed by complete registered-key iteration. New CI required.

- Follow-up: registered shared screen identities and workflow membership, corrected the Nx cross-project import using a scoped alias, extracted product transport-schema logic into contract modules without changing the wire format, and extended literal guard to selected shared runtime modules. Prior boundary/configuration checks passed; lint reported the corrected relative import. Latest CI remains required.

- Life reference layout correction: align Japanese reference choices and field labels, group premium/rate/payout controls and actions, remove misleading AUD threshold from the common view, correct cross-rate direction, retain scoped currency overrides and existing transport shape. Added UI and browser regressions. Real quote and installment choice requirements remain unresolved.

- Architecture charter and ADR-008: define lightweight code-first direction, localized add/modify/delete, developer onboarding and measured production quality/traffic/recovery targets. Proposed design baseline, doc-only; owner review and later evidence-based refactoring, traffic sizing and production readiness remain open.

- Phase 0 initial design methodology: document business-first, data-centric, technology-last decision order, data ownership/lifecycle/integrity/history, workload analysis, system boundaries, production and developer goals, validation scenarios and phase exit criteria. Extend charter and ADR-008; no database selection, approved business model or runtime changes. Design deliverables remain open.

- Charter alignment: consolidate existing tenant/product policy and presentation declarations, remove redundant scope files and derive layers from tenant definitions. Preserve resolvers, cache bounds, API and generated artifacts. Add regression checks and developer change guide; revise Phase 0–7 roadmap. Full CI and owner review required; broader data/domain and production design open.

- Complete configuration localization for both registered products and all 36 tenant definitions: move Life presentation into its own product definition, derive product layers from product-registry, keep Health's inherited defaults, and verify every registered scope contributes only its declared overrides. Twelve fewer configuration files than pre-PR main; no new product or tenant business values. Earlier PR revision CI passed; latest revision requires fresh verification.

- Component-driven product workflow: replace per-product screen metadata with standard derived plans and optional design capability; pair input and review implementations, add typed common-panel extension and reusable default coverage. Preserve existing exceptional Delta-20 coverage replacement, required sections, lazy loading and cache bounds. Add exact tenant eligibility from product definitions to generated scope support and selector/server checks; existing 72 scopes unchanged. Generalize Nx product scope tag. Regression tests and full CI required; no real product, new business data contract or production performance claim.

- 2026-12-13 — Screen-local action lifecycle: A101 validation/reset, A102 submission and A105 results refresh use a generic per-mount controller. See [developer guide](../reference/workflow-and-interactions.md#screen-actions) and [ADR-011](../decisions/ADR-011.md). Tests added; CI evidence in PR. No insurer calculation API or workflow rewrite introduced.

- 2026-12-13 — PR #9 extended: all five screens declare mandatory START; lazy modules preserve initialization; A105 uses shared scoped query for START and direct refresh; A101 emits validated outcome and A102 owns submission API; workflow alone resolves navigation with guarded receipt transitions. [ADR-011](../decisions/ADR-011.md), [developer guide](../reference/workflow-and-interactions.md#screen-actions). Earlier CI passed before this extension; latest checks pending. No insurer API, generic nested engine or persisted workflow added.

- Screen-owned configuration refactor: moved the five screen identities, templates, configurable IDs, composition slots and sparse presentation overrides into local data-only descriptors. Tenant/product definitions retain business policy. Existing hierarchy, START, workflow navigation and backend export retained. See [ADR-012](../decisions/ADR-012.md) and [developer guide](../reference/screen-configuration.md#screen-owned-configuration); CI and owner review pending.

- Conditional screen flow increment: PR #10 merged after full verification. Added guarded response navigation, conditional UI on typed previous-screen/START data and live API query responses, hierarchical rule precedence, static constraint protection and regression coverage. [ADR-013](../decisions/ADR-013.md). Latest feature CI pending.

- Repository cleanup: removed full-scope compatibility aggregation, redundant screen identity forwarding, unused exports/types and orphaned mock fixture. Simplified the menu toggle to React state and removed Zustand. Compiler and regression tests now use screen-local descriptors; retain security and business capabilities and existing generated export parity. [Cleanup audit](audits.md#cleanup-audit). Latest CI pending.

- 2026-12-13 — A101 developer onboarding: added [file-by-file execution walkthrough](../reference/a101-execution-walkthrough.md#a101-execution-walkthrough) with source-derived inputs/outputs, rendering, scope variation, NEXT and debugger checkpoints; linked from the documentation hub and corrected the runtime overview's server/client resolution description. Documentation only; no runtime behavior changed, no local application execution or CI result claimed.

- 2026-12-13 — PR #13 expanded into documentation refactoring: task-based hub, concise current architecture (old handbook retained in Git history), current authoring recipes and configuration/template contracts, standardized A101–A105 specifications, and separation of historical evidence from current status. No application or architecture behavior changes. Verification and review belong to the PR revision.

- 2026-12-13 — Added six reusable workspace screen templates (details, master–detail, selection, documents, decision and work queue) through the existing scoped registry. Typed slots, responsive layouts, Storybook previews and component test cases are included; existing screen metadata, API contracts and generated outputs are unchanged. No new numbered screens or business APIs. See [basic template guide](../reference/ui-catalogue.md#basic-screen-templates). CI and browser/device evidence belong to the feature PR; no local build or runtime tests claimed.

- 2026-12-13 — Expanded PR #15 with comparison, timeline/history, report and administration templates (22 IDs total), controlled generic enterprise UI primitives, all-template Storybook previews, test cases and a unified [enterprise template and UI guide](../reference/ui-catalogue.md#basic-screen-templates). Existing A101–A105 metadata, APIs and generated outputs unchanged. File storage/secure upload, PDF preview, production session recovery, in-app dirty-navigation policies and e-signature remain requirement/integration work. CI evidence must match the expanded PR head; prior checks applied to the earlier six-template revision.

- 2026-12-13 — Extracted application-independent split/column/tab/grid/centered layouts, page and step frames, action bar, panel, comparison table and timeline into framework/screen-templates. Workspace retains all 22 registered business template IDs, resolved configuration context and business slot policies. Updated template/ownership references and added direct primitive regression tests. No screen metadata, API, version or generated configuration changes; full CI and physical device review remain revision-specific.

- 2026-12-13 — Repository formatting standard: shared Prettier/EditorConfig, Java Spotless (AOSP), source-format commands and CI formatting check. Generated configuration and clients remain excluded; no business contract or release version changes intended. See [source formatting](../../README.md#source-code-formatting). Verification and actual formatting diff are tracked in the formatting PR.

- 2026-12-13 — Main-brand header/footer and centralized inherited visual tokens; tenant and subtenant theme applied through the shared MUI provider. See [branding](../reference/ui-catalogue.md#branding). CI and visual verification tracked in the feature PR.


2026-12-13 — Responsibility-based workspace refactoring (ADR-014): co-located numbered screen descriptors and views; extracted A101/A102 composition/actions; moved journey state and runtime into workflows; grouped portal access/composition/API modules; consolidated configuration resolvers without changing snapshot shape or bounded cache capacities. Updated generators, guards, aliases and regression tests. Full CI and comparative production performance remain verification gates; no local browser measurements claimed. See [decision](../decisions/ADR-014.md) and [folder map](../reference/screen-configuration.md#responsibility-hierarchy).

2026-12-13 — ADR-014 client naming refinement: rename numbered-screen view projects and the mounted application workflow runtime project to client/. Preserve all executable source contents, Nx project identities, public aliases, lazy imports, server configuration boundaries and generated configuration. Update scaffolding, checks, tests and current documentation. Original PR #20 passed full CI and was merged; verification of this rename is tracked separately in its PR.

<a name="change-journal--stateless-execution-simplification--adr-015"></a>

### Stateless execution simplification — ADR-015
Removed bounded runtime configuration/variant caches and cache-specific tests/metrics; static indexes are built before requests. Removed React access memoization, moved customer rows into mounted screen state, and simplified services to native factory injection. Retained independent authorization and request pipeline. Rationale and trade-offs: [ADR-015](../decisions/ADR-015.md). CI and comparative performance evidence pending; no speedup claimed.

<a name="change-journal--adr-015-principles-refinement"></a>

#### ADR-015 principles refinement
Owner requested broader industry principle coverage and clarification of implementation rules. Added full SOLID, DRY, cohesion, loose coupling, resilience, accessibility, testability and related practices to coding standards; distinguished industry principles from project decisions. Functions and classes are both supported, with no mandatory functional-first preference. No business caches or browser business-data persistence remain project-specific restrictions. Documentation-only refinement; no source rewrite or new runtime abstractions.

<a name="change-journal--architecture-compliance-follow-up"></a>

#### Architecture compliance follow-up
Investigated PR #22 CI: formatting failed before typecheck or tests. Adjusted reported source formatting, encapsulated static layer lookup behind a frozen get-only interface with immutable cloned values, added regression coverage and browser-storage lint restrictions. Expanded standards with information hiding, contract design, state ownership, compatibility, durable idempotency, integrity, supply chain and fitness functions. Production capabilities remain explicitly deferred pending approved requirements. CI verification pending.

<a name="change-journal--authorized-page-ownership-and-execution-simplification--adr-016"></a>

### Authorized page ownership and execution simplification — ADR-016
Reviewed the merged PR #22 baseline against eleven execution and engineering areas. Shared access verification, page-owned providers and explicit browser projection remove duplicate layout/page access; application branding reuses the configuration policy. Removed redundant resolver scope validation, consolidated journey provider composition, narrowed browser API scope and normalized malformed response errors. Added projection, access and transport regression tests. Retained service injection, screen START, lazy product/module loading and separate timing adapter. No version bump, runtime cache, browser storage or production security/persistence changes. Full CI and comparative performance evidence pending. See [execution audit](audits.md#execution-audit) and [ADR-016](../decisions/ADR-016.md).

<a name="change-journal--ci-timing-stabilization--adr-016"></a>

#### CI timing stabilization — ADR-016
The PR verification run 49085311403 passed all stages (132 component/unit tests, nine Java tests, five E2E tests and the configured performance test). The concurrent push run 49085288659 exceeded Vitest's five-second whole-test timeout on the multi-screen registration review/edit test; the same test completed in 3.092 seconds in the passing run. Set a targeted 15-second whole-test budget for this scenario only; preserve assertions, individual UI waits and production performance thresholds. New revision CI pending; no runtime code change.

<a name="change-journal--master-follow-up-backlog"></a>

#### Master follow-up backlog
Consolidated architecture recommendations, deferred ENG items, production prerequisites, operations and scale acceptance into docs/future-scope.md with stable IDs, suggested owner roles, priorities, dependencies and completion evidence. Recorded PR #23's passing 6250ad2 revision and its open merge status at time of recording. Linked existing references; documentation-only, no runtime changes or task implementation authorized. New revision verification pending.

- PR #26 — Conditional presentation standardization: typed form/backend facts, denial-only guards and optional component wrapper; A101 currency visibility, A105 combined search/API facts, and Product UI Provider naming. Verification in PR checks; insurer APIs remain unconnected. See [conditional screen flow](../reference/workflow-and-interactions.md#conditional-screen-flow).

<a name="change-journal--hybrid-architecture-consolidation--adr-017"></a>

#### Hybrid architecture consolidation — ADR-017
Moved A101–A103 composition to screen-owned server modules; removed duplicate client materialization, test-only production aggregation and unused client transition/preload adapters. A101 owns interactive form state; shared workflow retains the committed checkpoint and review snapshot. Split HTTP transport by execution boundary within one framework library. Compatibility JSON routes retained pending consumer inventory. Full CI and comparative performance evidence pending; see [ADR-017](../decisions/ADR-017.md).

<a name="change-journal--architecture-governance-agent--adr-018-2026-12-14-jst"></a>

#### Architecture governance agent — ADR-018 (2026-12-14 JST)
Added read-only GitHub custom agent and Codex skill, canonical 16-category review guide, deterministic architecture evidence runner with tests, PR/main/manual/weekly workflow, and PR review fields. No runtime change or automatic AI approval. Full CI and semantic owner acceptance pending. See [governance](../reference/architecture-governance.md#architecture-governance) and [ADR-018](../decisions/ADR-018.md).

<a name="change-journal--bounded-customer-search--adr-021-2026-12-14-jst"></a>

#### Bounded customer search — ADR-021 (2026-12-14 JST)
A105 reads one scoped page, validates page/query bounds, debounces and cancels stale searches, and distinguishes unfiltered customer count from matching results. Existing GET customers remains compatible. See ADR-021; CI and production-volume validation pending.

<a name="change-journal--ui-first-governance-scope--adr-018-amendment-2026-12-14-jst"></a>

#### UI-first governance scope — ADR-018 amendment (2026-12-14 JST)

Retain the governance agent and all non-localization changes. Focus the 16 review categories on frontend architecture, customization, UX and resilience to unavailable/slow/rejected backend responses. Defer backend design recommendations and localization. PR #32 closed without merge. Existing safety and CI gates unchanged. No runtime change; verification tracked in the amendment PR.

<a name="change-journal--revert-bounded-customer-search-pr-31"></a>

#### Revert bounded customer search (PR #31)

Owner requested reverting PR #31 while retaining its merged PR status and history. Restored the pre-PR #31 A105 client filtering, customer API, backend support, configuration, tests and active documentation. ADR-021 is withdrawn from the active decision register; the original decision remains available in PR #31 history. Bounded server-side search is deferred. The subsequent UI-first governance update (PR #33) and all unrelated work remain intact. Revert CI pending.

<a name="change-journal--ui-only-governance-remediation--adr-019"></a>

#### UI-only governance remediation — ADR-019

Owner narrowed PR #29 to frontend and Next BFF work. Removed all proposed Java/backend tests and API contract modifications, including the new persisted checkpoint read and its dependent UI refresh recovery. Preserve mounted exact-operation retry, definite-rejection correction, Life-owned presentation and transition performance checks. Existing backend replay/validation behavior remains unchanged. Full CI pending on the revised PR.

<a name="change-journal--ui-cleanup--adr-021"></a>

#### UI cleanup — ADR-021

Consolidate Life/Health coverage fields, review rendering, visibility, indexed scope resolution, A102 action state, layout forwarding, branding and workspace query client ownership. Keep the existing service and API contracts, reusable framework primitives and RSC serialization boundary. Isolate dashboard count errors and update active execution walkthroughs. Verification pending in cleanup PR.

<a name="change-journal--dynamic-ui-interactions--adr-022"></a>

#### Dynamic UI interactions — ADR-022

Extend existing action, conditional presentation and screen-entry contracts, plus scoped UI-only transition/history utilities and typed response mapping. Integrate A105 refresh and A101 Life requiredness/dirty warning; add isolated mocked interaction story and regression coverage. Existing committed workflow destinations, backend/API contracts and disabled financial operations unchanged. Full CI pending.

<a name="change-journal--current-screen-cleanup-2026-12-14-jst"></a>

#### Current-screen cleanup (2026-12-14 JST)

Reviewed A101–A105 and their shared presentation consumers. Removed screen-to-screen type forwarding and unused implementation exports; A101 selects one registered panel component instead of creating every panel's JSX; A102 shares one existing controller between review and submitted-details mode; A105 invokes refresh directly and delegates table markup to the existing EnterpriseTable. Regression coverage retains the mandatory name column, scoped column labels/order logic, empty/filter/refresh behavior and existing action semantics. Kept A103 composer signature, documented A104 workspace details, explicit metadata, reusable framework capabilities and tests. No new generic provider or framework layer, backend or navigation changes. Full CI and visual acceptance pending.


2026-12-15 — Screen-owned rule composition (ADR-018, PR #44): removed standalone product UI packages, relocated implementations to owning screens, extracted shared helpers, and introduced explicit scope rules and lazy module loading. Existing backend contracts and generated policy export retained. CI and owner review required before merge. See [decision](../decisions/ADR-018.md).

- Dependency-aware screen composition (ADR-024): group existing responsibilities into four logical stages, overlap selected product UI loading with authorized configuration resolution, and start screen-rule loading before synchronous policy resolution. Preserve configuration shape, scoped rules, validation and committed navigation. Concurrent scope parity regression added; full CI and comparative performance evidence pending.

- A101/A102 Life calculated output summaries (ADR-025): separate screen-local layout descriptors, reuse generic summary rendering, empty initial state, injectable bounded calculation read, validated mounted workflow result and read-only confirmation projection. Existing coverage and committed transition contracts remain unchanged. Mock integration regression and configuration checks added; exact-revision CI and approved insurer service/persistence remain open.

- 2026-12-16 — Post-PR #54 frontend cleanup: remove five unused legacy form components, their obsolete source file and re-export, one unused SSR timing helper and one unused alias. Keep the restored screen-owned configuration architecture, active form and workflow behavior, all reusable documented capabilities and existing checks. See [cleanup audit](audits.md#cleanup-audit--2026-12-16--post-revert-frontend-cleanup) for consumer evidence and the PR for exact-revision verification.

2026-12-16 — Retained screen-first composition after comparing tenant-first, product-first and hybrid ownership. Renamed the screen metadata foundation folder, grouped Life field identities and options, and removed redundant catalogue/product forwarding while preserving scoped lazy rule loading and screen-local behavior. See [ADR-026](../decisions/ADR-026.md) and [screen-owned configuration](../reference/screen-configuration.md#screen-owned-configuration). Baseline main CI and governance passed; candidate results and owner review are tracked in the task PR. No backend, generated policy or performance claim.

2026-12-16 — Co-located the customer search composition and presentation facts with A105 and removed the redundant customer domain Nx project, alias and ownership entry. The existing route, scoped read, START/REFRESH lifecycle, rules and UI remain unchanged. See [A105](../screens/A105.md) and [ADR-026 follow-up](../decisions/ADR-026.md#follow-up--customer-search-ownership); candidate verification and owner review tracked in the task PR.

2026-12-16 — [ADR-027](../decisions/ADR-027.md): flatten the numbered-screen rule hierarchy, organize explicit shared descriptors, deduplicate Life summary and Delta wording, match rules before composition, support scoped paired panel UI and response-driven A101/A105 presentation. Preserve backend/API, permission checks and acknowledged workflow semantics. Configuration parity, layout and 56 core tests passed locally during implementation; exact-revision CI, component verification and semantic owner review tracked in PR. No production or performance claim.

- 2026-12-17 — Axios transport and typed screen mapping ([ADR-028](../decisions/ADR-028.md)): promote existing locked Axios to a direct dependency; centralize browser/upstream access, validate typed endpoints, and use apiAction over resultAction for A105 projection and binding. Preserve no-cache, admission, safe errors, session expiry, navigation and approval gates. No new backend contracts. Verification evidence and review limitations in the task PR.

- 2026-12-17 — Documentation-only follow-up to merged PR #59: expanded ADR-028 with HTTP transport, lifecycle, contract, mapping, performance and enterprise-fit comparison matrices, owner selection rationale and verified implementation history. No code, dependency, configuration or API change.

- 2026-12-17 — [ADR-029](../decisions/ADR-029.md): prepare immutable screen rule indexes at lazy module evaluation, reuse unchanged component values and product-only base composition, replace the request-scoped resolver factory with stateless functions, and resolve only component constraints during registration validation. Generated backend policies unchanged across 360 screen scopes; 58 core tests passed, including 100 concurrent mixed-scope resolutions. Warm configuration-only benchmark and limitations in ADR; full CI and owner review pending.

- 2026-12-18 — [ADR-030](../decisions/ADR-030.md): dynamic navigation is the default; screen events may choose a destination using conditions. A102 BACK selects A101 or A103 based on editable versus completed review state. The optional requested destination is checked before commitment and against the returned acknowledgement. No mode flag or static action-to-screen mapping. Existing demo paths and recovery retained; verification in task PR.

- 2026-12-18 — [ADR-031](../decisions/ADR-031.md): authorized resume using opaque workflow ID and one committed checkpoint/model read; destination START uses persisted model without a redundant network request, preserving stateless Node.js. Existing demo database only; production Cosmos DB mapping documented. Verification in task PR.

- 2026-12-18 — [ADR-032](../decisions/ADR-032.md): resolve shared top-region component descriptors separately, reuse scoped structural composition, typed presentation and action hooks, and migrate application progress away from hardcoded screen step numbers. Progress restores from committed semantic state; explicit skipped status supported. No backend, storage or API changes. Verification and semantic owner review in the task PR.

- 2026-12-18 — Cross-field synchronization and global (mounted application) model updates: explicit typed patch and validated API mapping, A101 contractor-to-insured copy and Life design reset. [ADR-033](../decisions/ADR-033.md); exact-revision checks and independent review in feature PR. No new business persistence policy or automatic insurer-specific field rules.

2026-12-18 — UI-01: optional typed component event binding for configured fields, buttons and expandable sections. Common and selected scoped rules feed the current screen; A101 copy and Life reset use existing local actions. Synthetic lookup validates response mapping, dependent updates, cancellation, stale/error behavior and no recursive programmatic events. No backend, storage, dependency or generated output change. See [ADR-034](../decisions/ADR-034.md); exact-revision verification and owner review tracked in the feature PR.

2026-12-18 — Repository cleanup: remove unused workspace query provider and dependency, consolidate all enabled configured buttons onto validated component events, remove forwarding-only server wrappers and narrow internal exports. Existing UI, workflow, security and API contracts retained. See [ADR-035](../decisions/ADR-035.md) and [cleanup audit](audits.md#cleanup-audit); exact-revision CI and independent owner review required.

---

<a name="commit-history"></a>

## V1 development commit history

This is a normalized index of the initial development milestones. Original Git commit messages and SHAs are retained for shared-history safety; V2–V5 labels in historical messages did not represent releases. Future PRs use Conventional Commit titles. No release has been declared.

| Commit | Normalized description |
| --- | --- |
| [47ce69e](https://github.com/ketanlotake/enterprise-ui-framework/commit/47ce69e046a4fc0e788457651958d38e2f52f928) | chore(repo): initialize repository |
| [eca6325](https://github.com/ketanlotake/enterprise-ui-framework/commit/eca632520e68e6122f447423cd5e2de88e15d3d2) | feat(framework): initialize multi-tenant UI framework |
| [18ddc02](https://github.com/ketanlotake/enterprise-ui-framework/commit/18ddc02531772311719f78ff058b8eea8601697b) | docs(architecture): consolidate developer handbook |
| [e2aa4a1](https://github.com/ketanlotake/enterprise-ui-framework/commit/e2aa4a17d8eb49b71618fd3f1ded20509be7a7c7) | docs(architecture): compare enterprise technology alternatives |
| [75582be](https://github.com/ketanlotake/enterprise-ui-framework/commit/75582be4ce9b133aa391da0d29cade7fd75c4fa5) | docs(architecture): summarize technology selection |
| [fecebd0](https://github.com/ketanlotake/enterprise-ui-framework/commit/fecebd0dd23a5112c890b9de692d737763c018de) | feat(framework): implement scoped runtime and request pipeline |
| [1bac281](https://github.com/ketanlotake/enterprise-ui-framework/commit/1bac281ce7118890b2b811c29dde4a67673b9970) | feat(tenant): add hierarchy and performance safeguards |
| [4b819e6](https://github.com/ketanlotake/enterprise-ui-framework/commit/4b819e656fe02a26cca2741bf13bb59ba482a87a) | feat(workflow): implement tablet registration and confirmation |
| [dfe8780](https://github.com/ketanlotake/enterprise-ui-framework/commit/dfe8780cac939d83143fd64ce790bf36041fe502) | refactor(workspace): separate platform and number screens A101–A105 |
| [540aaf1](https://github.com/ketanlotake/enterprise-ui-framework/commit/540aaf16f7b1948be637d2a39c55a2d84abf1ec1) | feat(life): add product design fields and confirmation |
| [073c5da](https://github.com/ketanlotake/enterprise-ui-framework/commit/073c5dad58bd8021e548ba74cbf87b8a0fb8da24) | fix(workflow): isolate product drafts and reset behavior |
| [1d890e5](https://github.com/ketanlotake/enterprise-ui-framework/commit/1d890e5e9991454904ea7facee426626f99a90e0) | feat(life): organize product details into tablet modules |
| [b1961c9](https://github.com/ketanlotake/enterprise-ui-framework/commit/b1961c96ba8f79b4621cd497bc8a70c87355a496) | feat(config): introduce hierarchical presentation resolver |
| [7165d0e](https://github.com/ketanlotake/enterprise-ui-framework/commit/7165d0eb76e4d5d4071f311ef2cd424f51af31d4) | feat(config): add typed controls, defaults and field constraints |
| [1ccc211](https://github.com/ketanlotake/enterprise-ui-framework/commit/1ccc211a9930c2cebc392a0e19583388423f3022) | feat(screens): integrate configuration across A101–A105 |
| [e4feec0](https://github.com/ketanlotake/enterprise-ui-framework/commit/e4feec0a7a6e4f2048f005abf5abd8c4da52724b) | feat(backend): enforce shared field policy and add scoped tests |
| [a642f58](https://github.com/ketanlotake/enterprise-ui-framework/commit/a642f5851007ed62b87ce76cf12cdf1b8326972d) | fix(workflow): preserve configured review identities and reset behavior |
| [17bce60](https://github.com/ketanlotake/enterprise-ui-framework/commit/17bce60a10a982ee0cb2916153edae0dfcf7fb57) | fix(config): correct bounds validation and radio blur types |
| [d955a45](https://github.com/ketanlotake/enterprise-ui-framework/commit/d955a454f19d174d2c20ac8144ef5cd0c3855660) | chore(repo): standardize unreleased v1 development baseline |
| [90ac5ad](https://github.com/ketanlotake/enterprise-ui-framework/commit/90ac5ad19056c79a8d6ca40fe5f5af6a8fb3fe06) | ci(repo): establish multi-team review and release governance |
| [79254ee](https://github.com/ketanlotake/enterprise-ui-framework/commit/79254ee60aa3082e074d7c4c9cc95619c306bd08) | fix(ci): validate pull requests against trusted policy and support merge queue |

## 2026-12-18 — Audience-based documentation consolidation

- Scope: documentation-only IA refactor for executive and technical audiences; a seven-document reading path, execution-ordered current design, decision sequence, capability baseline and delivery roadmap.
- Merged related technical guidance into topic references; retained all existing ADRs and the master TODO list, screen/product specifications, historical audits and verification. Relative references updated; old source paths are recoverable from Git history.
- No application behavior, technology selection, API contract, backend, backlog task status or historical decision changed. Proposed leadership narrative and success metrics are clearly distinguished from measured benefits and approved goals.
- Verification: structural link and retention checks; exact-revision workflow results and independent owner review to be obtained in the implementation PR. No application tests or production approval asserted.

2026-12-18 — Screen developer organization: common sections and children, static product design, scoped rules, live conditions and screen actions separated across A101–A105 under [ADR-036](../decisions/ADR-036.md). Serialized configuration parity across 360 screen scopes, compiler parity for 72 policies and 65 Node core tests passed locally. Existing backlog retained; exact-revision CI and independent owner review required.
