# Architecture principles and coding standards

The framework is a configuration-driven modular enterprise UI with stateless request-scoped server execution. These rules apply to both framework and workspace code. Industry principles inform design; ADRs record project-specific choices. They are not claims of formal standards certification. See [ADR-015](decisions/ADR-015.md) and [architecture charter](architecture-charter.md).

## 1. Industry-established engineering principles

| Principle | Application and review criteria |
| --- | --- |
| KISS (Keep It Simple) | Prefer the smallest solution meeting real requirements; remove unnecessary layers and forwarding wrappers. |
| YAGNI (You Aren't Gonna Need It) | Add abstractions for demonstrated requirements or mandatory safety, not hypothetical future features. |
| DRY (Don't Repeat Yourself) | Centralize authoritative knowledge and genuinely common behavior. Do not couple unrelated features solely to remove similar code. |
| Single Responsibility (SOLID S) | A module has a coherent responsibility and reason to change. Separate screen rendering, workflow decisions, access and transport. |
| Open/Closed (SOLID O) | Extend common behavior through existing typed composition and sparse overrides; modify core logic when its actual contract changes. |
| Liskov Substitution (SOLID L) | Substitutable adapters and implementations preserve contracts, error behavior and invariants; verify through contract tests. |
| Interface Segregation (SOLID I) | Keep dependency contracts focused on operations consumers actually need. |
| Dependency Inversion (SOLID D) | Business logic depends on suitable abstractions at external I/O boundaries; assemble concrete adapters at the application boundary. |
| Separation of Concerns | Keep presentation, orchestration, business rules, security and infrastructure responsibilities distinct. Group related helpers rather than splitting arbitrarily. |
| High cohesion / low coupling | Keep related behavior together, minimize cross-module knowledge and avoid cycles and unrelated dependency fan-out. |
| Composition over Inheritance | Assemble screens and product variations from components and behavior; avoid deep inheritance trees. |
| Explicit dependencies and context | Pass required input, dependencies and verified request context explicitly; avoid hidden global business state or service locators. |
| Immutability and encapsulation | Protect static definitions and shared contracts; local mutation is acceptable within clear ownership. TypeScript readonly alone is not runtime enforcement. |
| Deterministic logic | Configuration, validation and workflow transitions should produce equivalent results for equivalent inputs; isolate time, randomness and I/O where useful. Functions and classes are both acceptable; neither style is mandatory. |
| Convention over Configuration | Provide sensible shared defaults and specify actual tenant, product and screen differences only. |
| Stateless processes | No request affinity or retained request-specific state in server services; independently authorize every protected request. |
| Measure Before Optimizing | Profile actual workloads, locate bottlenecks, change the smallest relevant part and measure again. No-cache policy remains binding. |
| Security and privacy by design | Least privilege, deny by default, defense in depth, validated boundaries, safe errors, minimized data and no sensitive logs. |
| Fail fast and resilience | Reject invalid inputs at boundaries; bound requests and I/O, handle failures and cancellation, and never automatically retry non-idempotent writes. |
| Testability and observability | Test behavior and contracts, include isolation and failure tests, correlate structured logs and measure latency, CPU and memory. |
| Accessibility and progressive enhancement | Follow applicable WCAG accessibility requirements, semantic controls, keyboard/focus behavior and responsive layouts; verify with tests and manual review. |
| Continuous integration and evolutionary design | Small reviewable changes, automated regression gates, backward-compatible contracts where required, and ADRs for material decisions. |

## 2. Selected architectural patterns

| Pattern | Scope and fit |
| --- | --- |
| Modular monolith / layered ownership | Framework provides reusable platform mechanisms; workspace owns business rules. |
| Component-based UI | React screens compose reusable fields, panels, templates and product behavior. |
| Configuration-driven architecture | Immutable typed definitions and sparse scope inheritance; no generated full combination matrix. |
| Workflow-oriented architecture | Screen actions emit typed outcomes; the owning workflow decides navigation. |
| Stateless request-scoped execution | Independent trusted server and backend contexts; mounted browser journey state has a separate lifecycle. |
| Dependency injection / ports and adapters | Native constructor, factory or parameter injection at infrastructure boundaries; avoid unnecessary interfaces for simple local logic. |
| Functional core / imperative shell | Useful for deterministic logic and isolating I/O; not a mandated programming paradigm or class restriction. |

These choices align with useful Clean Architecture, Hexagonal Architecture and Twelve-Factor principles. Do not force their complete folder structures, introduce distributed services, or invent layers merely to match a named pattern.

## 3. Project-specific decisions (mandatory)

| ID | Rule |
| --- | --- |
| P01 | No application-managed runtime caches of resolved configuration, policy, variants or completed business responses. Immutable static indexes, normal module loading, static assets and bounded infrastructure are not business caches. |
| P02 | No application use of browser localStorage or sessionStorage for business data, request context, credentials or drafts; use mounted screen/journey state and authoritative backend persistence where required. |
| P03 | Functions, classes and factory-created services are equally permitted; choose the simplest implementation that honors statelessness, encapsulation and testability. Prefer a module-level stateless function for pure resolution/validation/mapping; use a class or factory when it adds genuine encapsulation or injected dependencies. Do not create request-scoped service/resolver wrappers merely to pass context. |
| P04 | Native TypeScript dependency injection; no external DI container or new generic execution layer without an approved ADR. |
| P05 | Explicit verified server context; AsyncLocalStorage for infrastructure correlation rather than hidden business dependencies. Never trust browser authorization. |
| P06 | Workspace depends on framework, never reverse. Server-only definitions must not enter browser bundles. |
| P07 | Screen-owned TypeScript configuration, sparse typed overrides, local numbered identities starting A101; no giant generated scope registry or application configuration JSON. |
| P08 | Every numbered screen declares START; actions emit outcomes; workflow chooses destinations. No empty files merely for convention. |
| P09 | Main-company chrome and effective tenant branding via shared semantic tokens. |
| P10 | Preserve independent route authorization, authoritative backend validation, no-store protected requests and distinct server, backend and browser lifecycles. |
| P11 | No unnecessary network calls or retained request references; cancel obsolete reads, release resources on completion/failure and maintain safe write semantics. |
| P12 | Strict TypeScript, formatting, lint, dependency direction, configuration parity, concurrency and end-to-end regression checks; document material decisions in ADRs. |

## 4. Implementation and review checklist

- Is the change required, coherent and owned by the correct module?
- Are inputs, outputs, dependencies and failure behavior clear?
- Are tenant, product and user authorization independent of browser state?
- Is shared state immutable or explicitly bounded infrastructure, with no business cache or browser persistence?
- Are contracts substitutable, accessibility preserved and tests appropriate?
- Is any performance claim supported by comparative measurements?
- Are current documentation, ADR and change journal updated when impacted?

Prepare authored data-only rules once at module initialization and reuse frozen nested references; never remove defensive user-data snapshots or authorization. Synchronous configuration merging still consumes event-loop CPU. No cache is an owner requirement, not a claim of improved latency. Keep independent access checks and measure duplicate reads before redesigning route ownership. Existing code need not be rewritten merely to use a different programming paradigm.

## 5. Additional engineering principles and acceptance gates

| Principle | Required implementation or evidence |
| --- | --- |
| Information hiding / Law of Demeter | Use supported entry points and narrow contracts; no unnecessary knowledge of internal structures. |
| Design by Contract | Validate untrusted inputs and upstream outputs; document preconditions, postconditions, invariants and error semantics; test adapter substitution. |
| Single Source of Truth | Authored catalogue owns policy; screen metadata owns presentation; workflow owns draft/review; backend owns committed records. Verify generated export parity. |
| Explicit state ownership | Identify owner, mutation authority, lifetime and cleanup for each stateful resource. |
| Idempotency and integrity | Production writes require durable atomic operation identity, scope binding, payload consistency and reconciliation; never substitute an in-memory key map. |
| Compatibility | Review OpenAPI and validation changes for compatibility; require explicit migration and deployment strategy for breaking changes. |
| Fault isolation and graceful degradation | Bound concurrency, timeout and input size; isolate noncritical failures, test recovery and preserve authoritative write semantics. |
| Reproducibility and supply chain | Commit reviewed dependency lockfiles; frozen install, dependency and secret scanning, pinned build environments and remediation ownership. |
| Architecture fitness functions | Enforce dependency direction, client/server separation, no browser storage, no business cache and scoped invariants in CI where mechanically verifiable. |

Production identity, data integrity, persistence, retention, audit, compatibility and operational acceptance require approved contracts and measured evidence; do not mark them complete merely because a principle is documented.

## Authorized route implementation rule
Every protected page must independently authorize access before constructing its browser view. Use the shared server-only access resolver and explicit browser-context projection; route pages own the workspace provider through TenantProductLayout. Do not add a second authorization-only parent layout or a request-result cache. Protected APIs still authorize every request. Reuse the already resolved policy for application branding. Keep request/response and screen contracts narrow and validate upstream responses with safe errors. See ADR-016.

Name React components by their rendered or orchestration responsibility, not their containing folder. For example, `TenantProductLayout` resolves scoped branding, `TenantApplicationShell` supplies providers and navigation, and `ApplicationWorkflowEntry` selects the product workflow. Route default exports use meaningful page names. Distinguish authorized server context from projected browser context. Keep actual domain vocabulary and stable route, schema and event identifiers unchanged.
