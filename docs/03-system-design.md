# 03 — System architecture and detailed design

**Audience:** solution architects, technical leads and platform engineers.  
**Owner:** UI platform team; application owners own business-specific extensions.  
**Scope:** UI and Node.js/BFF first; the backend is described only as the authoritative supporting contract. The baseline is the unreleased V1 demo. [Capabilities](02-framework-capabilities.md) distinguishes existing behavior from production requirements.

## End-to-end execution sequence

Follow one application journey from A101 registration to A102 confirmation. The example scope is alpha/life. The browser initially receives only the current screen, not all possible workflow screens. Server Actions and ordinary typed HTTP requests are distinct execution paths.

```mermaid
sequenceDiagram
    participant B as Browser / React
    participant N as Next.js portal / BFF
    participant C as Active screen catalogue & composer
    participant S as Existing backend
    B->>N: Authorized page request
    N->>N: Resolve trusted context and scope
    N->>C: Resolve policy, provider, active screen
    C-->>N: Prepared active view and context projection
    N-->>B: SSR / RSC response
    B->>B: Hydrate, START, mount form model and rules
    opt Ordinary configured read/action
        B->>N: Typed Axios request
        N->>N: Authorize and validate
        N->>S: Scoped service request
        S-->>N: Service response
        N-->>B: Validated response or safe error
        B->>B: Screen-owned mapping and component update
    end
    B->>B: NEXT validates current model
    B->>N: Next Server Action: committed transition request
    N->>N: Reauthorize and validate
    N->>S: Persist workflow transition
    S-->>N: Committed acknowledgement and destination
    N->>C: Resolve and compose acknowledged next screen only
    C-->>N: A102 prepared view
    N-->>B: Acknowledgement + prepared view
    B->>B: Verify acknowledgement, install A102, START
```

### Stage-by-stage input, processing and output

The file/function-level [A101 trace](reference/a101-execution-walkthrough.md#a101-execution-walkthrough--0-function-call-summary) provides concrete illustrative values and source paths. The conceptual stage order below does not imply a separate class, service or network request for each stage.

| Stage | Input | Processing / ownership | Output | Failure boundary / detail |
| --- | --- | --- | --- | --- |
| 1. Browser entry | Authorized route, tenant/product route parameters | Next.js portal route; identify requested application context | Active route request | Invalid route/access handled before composition; [ADR-016](decisions/ADR-016.md) |
| 2. Server context | Route scope and authenticated request | Resolve authorized context; create explicit browser projection, independently authorize protected entry | Trusted request context and allowlisted browser context | No browser credentials treated as authority; [ADR-015](decisions/ADR-015.md) |
| 3. Configuration resolution | Screen ID, scope, ancestry | Select immutable authored fragments, resolve access policy, brand and exact scoped rules; overlap independent provider/config reads | Active screen configuration only | Invalid scope/rules rejected; [ADR-026](decisions/ADR-026.md), [ADR-029](decisions/ADR-029.md) |
| 4. UI composition | Active configuration and selected Product UI provider | Screen-owned composer assembles template, shared/common/dynamic descriptors, rules and actions | Prepared React view with necessary props | Unsupported or invalid registrations fail safely; [screen configuration reference](reference/screen-configuration.md) |
| 5. Rendering | Prepared view and allowed context | SSR/RSC, React hydration, workspace/product/screen providers | Mounted active screen | No inactive customer data preload; [ADR-017](decisions/ADR-017.md) |
| 6. START and interaction | Mounted context, initial/committed model and user inputs | ScreenRuntime START, React Hook Form, typed rules/events and data-only scoped updates | Ready UI / validated model or recoverable error | Mandatory START failure blocks affected screen; [workflow and interactions](reference/workflow-and-interactions.md) |
| 7. UI action | Typed configured event or navigation intent | Local action controller captures current model, validates and decides ordinary action vs workflow action | Typed API input or transition request | Invalid input remains on screen; [ADR-034](decisions/ADR-034.md) |
| 8. API / BFF | Typed request | Axios for ordinary HTTP, framework-native Server Action for transition; independent request context, scope, permission and schema | Authorized upstream service call | Timeout, rejection and malformed payload are distinct; [ADR-028](decisions/ADR-028.md) |
| 9. Backend | Scoped validated service contract | Existing supporting service independently validates business/access and persists transitions | Read result, rejection or committed workflow acknowledgement | Backend implementation redesign is outside UI scope |
| 10. Response | Upstream DTO or acknowledgement | BFF validates transport; owning screen maps read result; server composes only acknowledged destination | Safe error / mapped result / verified next view | Uncertain write retains exact mounted pending request; no optimistic navigation |
| 11. Browser update | Valid action result or committed destination/view | Apply to mounted screen model or install acknowledged view, run its START | Updated components or next screen | Ignore stale reads, guard transition identity/version and preserve committed state; [ADR-030](decisions/ADR-030.md), [ADR-033](decisions/ADR-033.md) |

### Where to inspect the design

- [Configuration and composition](reference/screen-configuration.md): scope, rule precedence, ownership, immutable plans and server composition.
- [UI catalogue](reference/ui-catalogue.md): stable component IDs, templates, branding and layout contracts.
- [Workflow and interaction contracts](reference/workflow-and-interactions.md): START, events, navigation, response mapping, failure behavior and committed restoration.
- [A101 function-by-function walkthrough](reference/a101-execution-walkthrough.md): detailed file names, concrete inputs/outputs and A101 to A102 transition.
- [Performance reference](reference/performance.md): budgets and measurement, not unsupported capacity claims.
- [Decision journey](04-architecture-decisions.md): rationale and alternatives in the same execution order.

The remaining chapters preserve the existing architectural boundaries and runtime reference, including limitations and supporting evidence.


## Detailed chapters

- [Enterprise UI Framework — current architecture](#architecture)
- [Runtime walkthrough — current journey and API execution](#runtime-walkthrough)

<a name="architecture"></a>

## Enterprise UI Framework — current architecture

**Status:** unreleased V1 reference implementation, not production-approved. Current demo: 36 effective tenants × 2 products, five numbered screen views. Target scale of roughly 50 screens is a design goal, not a demonstrated production capacity. [Project status](02-framework-capabilities.md#project-status) separates implemented and open work.

<a name="architecture--1-system-boundary"></a>

### 1. System boundary

```mermaid
flowchart LR
    Browser[Browser: React screens] --> Next[Next.js portal / BFF]
    Next --> Backend[Spring Boot services]
    Backend --> Demo[H2 demo workflow records]
    Config[Typed tenant and screen metadata] --> Next
    Config --> Export[Generated Java properties]
    Export --> Backend
```

Next.js handles authorized routes, server-rendered context/configuration and same-origin business APIs. The browser receives scoped data and renders React components. Spring Boot independently checks access and business policy. The application journey persists its draft, position and receipt transactionally in demo H2 storage. Insurer quote/issuance and approved production persistence remain unimplemented.

<a name="architecture--2-repository-map-and-ownership"></a>

### 2. Repository map and ownership

| Directory | Owner | Purpose |
| --- | --- | --- |
| `framework/contracts` | Platform | Generic typed contracts |
| `framework/configuration` | Platform | Scope hierarchy, immutable merge, composition, templates |
| `framework/screen-engine` | Platform | Screen entry, START, actions, transition guard helper |
| `framework/design-system`, `framework/layout-primitives` | Platform | Generic controls, providers, layout/frame/display primitives |
| `framework/request-pipeline`, `framework/http-client` | Platform | Request context, safe execution and transport |
| `app/portal` | Development | Routes, session/access adapter, composition root and services |
| `app/screens` | Development | Numbered screens, local configuration, server composer and client interaction |
| `app/journeys` | Development | Shared journey model, transition rules and mounted runtime |
| `app/templates` | Development | Business template compositions, scoped adapters and renderer registry |
| `app/screens/*/client`, `app/screens/shared`, `app/screens/catalogue` | Development | Screen-specific UI, cross-screen helpers and shared data-only descriptors |
| `app/products`, `app/tenants` | Development | One folder per product and tenant: definitions, policy, branding and shared metadata |
| `app/configuration`, `app/shell` | Development | Scope, policy and screen resolution; workspace providers |
| `app/data-access`, `app/contracts` | Frontend/backend | Typed transport, Zod schemas and OpenAPI |
| `backend` | Backend | Java controllers, services, policy and demo repository |

Dependencies point from `app` toward `framework`. Framework must not import app business IDs or modules. See [folder structure](reference/screen-configuration.md#folder-structure). Nx/ESLint and layout guards enforce declared boundaries; actual owner teams still need repository configuration. See [responsibility hierarchy](reference/screen-configuration.md#responsibility-hierarchy), [ownership](reference/screen-configuration.md#workspace-framework) and [developer change guide](05-developer-handbook.md#developer-change-guide).

<a name="architecture--3-technology-and-status"></a>

### 3. Technology and status

| Layer | Implemented baseline |
| --- | --- |
| Frontend | Next.js 16, React 19, TypeScript strict, Nx 22, MUI 7 |
| Forms and validation | React Hook Form and Zod 4 |
| Server state | Mounted React screen state and screen action controller; typed cancellable service functions; no query provider or retained inactive results |
| HTTP | Axios through centralized scoped browser/server clients; typed endpoints, Zod validation and the existing request pipeline |
| Localization | next-intl 4, demo menu translations |
| Backend | Spring Boot 3.5, Java 21, Maven |
| Tests | Node core tests, Vitest, RTL, MSW, Storybook, Playwright, Spring tests |

Version ranges are the V1 development baseline, not a security or support guarantee. Frozen pnpm installation is enforced; production tooling is deferred in [future scope](future-scope.md). Technology alternatives and historical reasoning remain in ADRs and the archived revision below.

<a name="architecture--4-screen-construction"></a>

### 4. Screen construction

```mermaid
flowchart TD
    R[Authorized Next route or committed transition] --> C[Active screen configuration]
    C --> S[Screen-owned server composer]
    S --> W[Workflow acknowledgement and prepared React view]
    W --> U[Client screen entry and START]
    U --> T[Workspace template layout]
    T --> F[Shared domain and product fields]
    F --> D[Framework design system / MUI]
```

The application route is shared by A101 registration, A102 confirmation and A103 completion; A104 dashboard and A105 customer search have their own routes. Read [A101 execution with inputs and outputs](reference/a101-execution-walkthrough.md#a101-execution-walkthrough) for concrete values and file paths. [Screen actions](reference/workflow-and-interactions.md#screen-actions) defines the mandatory lifecycle and [conditional flow](reference/workflow-and-interactions.md#conditional-screen-flow) describes live presentation.

Application entry has four logical stages, not four new framework modules: (1) authorized context and ancestry, (2) configuration (brand, common metadata, dynamic product/tenant rules and business policy), (3) screen composition with the selected product UI provider, and (4) client screen execution. After authorization, the selected provider import overlaps configuration resolution. Active-screen rule loading starts before synchronous effective-policy resolution; matching product and tenant rule modules already load concurrently. Validation and deterministic precedence complete before composition. The effective-policy snapshot retains brand and business policy together for compatibility; business policy belongs logically to dynamic configuration. Synchronous CPU work is not parallelized, and committed transition ordering is unchanged. See [ADR-024](decisions/ADR-024.md).

A101 validates and emits an outcome; the client requests a committed NEXT transition, Spring Boot persists and acknowledges the destination, and Next composes it. A102 requests SUBMIT; the backend finalizes the stored draft. The client installs the acknowledged view and checks the receipt and version. No new generic workflow registry, screen-action registry or runtime rule language.

<a name="architecture--5-configuration-and-variation"></a>

### 5. Configuration and variation

| Need | Use |
| --- | --- |
| Branding or business policy | Tenant definition |
| Coverage, design capability, eligibility | Product definition |
| Screen label, layout, component props, exceptional structure | Owning screen metadata |
| Common fields | Shared domain component |
| Product-only fields | Product component and paired review projection |
| Live UI condition | React or local typed conditional presentation |
| Journey transition | Owning workflow |

The server resolves common → product → each tenant ancestor → ancestor/product layers; mandatory restrictions are protected. For application screens only the active resolved descriptor travels in the RSC view. Scoped static presentation is attached to its owning sections, fields, shared components, template chrome or screen actions on Node.js rather than transported as a separate map. ScreenRenderer derives a mounted lookup for existing controls and validation. See [ADR-039](decisions/ADR-039.md). The client binds interactive product components in the selected Product UI Provider. Screen-local descriptors replace older tenant-owned presentation and global indexes. Rule-module preparation runs once on lazy module evaluation; stateless functions select immutable fragments, reuse unchanged values, and construct only needed outputs. See [ADR-029](decisions/ADR-029.md). Only minimal scope identity TypeScript and authoritative Java policy properties are generated; no application configuration JSON or generated global screen registry.

References: [typed configuration](reference/screen-configuration.md#typed-configuration), [screen metadata](reference/screen-configuration.md#screen-owned-configuration), [composition](reference/screen-configuration.md#screen-composition), [templates](reference/ui-catalogue.md#screen-templates), [component IDs](reference/ui-catalogue.md#component-catalogue).

<a name="architecture--6-runtime-state-and-resource-isolation"></a>

### 6. Runtime state and resource isolation

| Resource | Lifetime |
| --- | --- |
| Static definitions and finite rule indexes, product-only base composition | Module initialization (lazy for rule modules), deeply immutable; effective configuration is per execution |
| Browser API client and stateless server services | Module instance; never hold request-specific values |
| Theme and shell state | Mounted authorized workspace |
| Draft form and panels: active A101; review snapshot, return preferences and navigation | Mounted application workflow |
| Screen context and START result | Mounted screen entry |
| HTTP request ID, verified identity and permissions | Individual request |
| Dynamic presentation | Mounted screen/component only |

Scope keys incorporate tenant, product, user, locale, permission set, configuration version and ancestry as applicable. Protected pages own workspace providers; leaving a route unmounts its state, while scope switches remount workspace/workflow state. A101–A103 remain one route and preserve the journey. No customer draft in localStorage or global configuration cache. Cancellation prevents stale client updates; it cannot guarantee rollback of an accepted write.

<a name="architecture--7-protected-http-request-execution"></a>

### 7. Protected HTTP request execution

```mermaid
flowchart TD
    A[Browser typed data-access adapter] --> B[Next protected API route]
    B --> C[Generic request executor: request ID]
    C --> D[Origin check for writes / verified access adapter]
    D --> E[Scope and permission check]
    E --> F[Bounded endpoint input parsing]
    F --> G[Stateless service.executionDomain context + input]
    G --> H[Scoped server HTTP adapter]
    H --> I[Spring Boot: independent access and policy]
    I --> J[Validated response or safe error]
```

Sources: [BFF adapter](../app/portal/src/api/bff.ts), [services](../app/portal/src/api/services.ts), [browser data access](../app/data-access/index.ts), [server data access](../app/data-access/server.ts), [OpenAPI](../app/contracts/openapi.yaml). Context is independently constructed per request and passed to dependency-injected service functions; no mutable request fields in services. API route/session endpoints have separate lifecycles. The demo access adapter is local-only and must be replaced for production.

Validation exists at UI, BFF and Java boundaries; frontend UI rules are not authorization and the demo backend is not equivalent to full Life schema validation. Never treat an uncertain response as a confirmed failed write or auto-retry submissions. Immediate prior-operation replay is implemented for the demo workflow. The UI retains the exact uncertain request in mounted state and exposes explicit retry. Refresh recovery and production idempotency history remain deferred.

<a name="architecture--8-performance-and-resilience"></a>

### 8. Performance and resilience

- Route-specific snapshots, shared immutable rule indexes and product base composition; no runtime configuration caching. Component-only server validation avoids resolving unrelated screen structures.
- Lazy product UI providers and server-selected active screen views; no legacy client screen preload wrapper.
- Screen-owned customer data lifetime, streamed dashboard count, no bulk speculative scope prefetch.
- Per-process upstream admission, timeout, safe error handling, request correlation.
- Measure a production build, not development compilation; no production capacity or latency claim.

See [first-render performance](reference/performance.md#first-render-performance) and [hierarchical load testing](reference/performance.md#hierarchical-performance) for commands and limits.

<a name="architecture--9-production-gaps-and-design-governance"></a>

### 9. Production gaps and design governance

Real identity and access integration, complete business model and insurer quote contracts, persistent isolation/storage, backend rule parity and idempotency, telemetry, accessibility and deployment approval remain open. [Project status](02-framework-capabilities.md#project-status) is the current list. [Future scope](future-scope.md) is the deferred engineering backlog. [System design methodology](reference/design-foundations.md#system-design-methodology) defines required design evidence; [architecture charter](reference/design-foundations.md#architecture-charter) defines proposed acceptance goals.

Do not introduce a new abstraction for routine tenant/product/screen changes without a demonstrated need. A material architecture decision belongs in the [ADR register](decisions/README.md).

<a name="architecture--historical-reference"></a>

### Historical reference

The previous 23-chapter architecture handbook mixed the original starter, technology alternatives, and successive implementation notes. Its full text is preserved in [Git history at the pre-refactor main commit](https://github.com/ketanlotake/enterprise-ui-framework/blob/d3a44191b7f06ed3a3e8b0df5c48c44509c012ed/docs/architecture.md). It is historical, not current implementation guidance. Verification milestones remain in [VERIFICATION.md](../VERIFICATION.md).

<a name="architecture--stateless-execution"></a>

### Stateless execution
See [ADR-015](decisions/ADR-015.md) and [coding standards](06-engineering-governance.md#coding-standards). Configuration results are independently resolved; immutable source indexes are shared. Server access checks remain independent at route boundaries. No application-managed cache of completed business results; browser state lives only with its mounted screen/journey.

Functions, classes and factory-created services are valid implementations under the same statelessness and explicit dependency rules. No functional-first mandate. Business data, context, credentials and drafts must not be persisted in browser localStorage or sessionStorage. See the coding standards for industry principles versus project decisions.

<a name="architecture--authorized-page-ownership"></a>

### Authorized page ownership
See [ADR-016](decisions/ADR-016.md). Protected pages resolve access once, use an explicit browser context projection, and compose the page-scoped provider with TenantProductLayout. The root layout retains main-brand chrome. A shared server-only access operation is also called independently by protected APIs; no result is reused across requests. Application branding comes from the already-resolved policy. The workflow selects its registered entry on the server. ApplicationScreenView binds the product variant. ScreenRenderer supplies active template and component providers for workflow and standalone screens; each owning screen derives its input, runs START and handles its own actions. Transport validation maps malformed successful responses to safe 502 errors.

<a name="architecture--hybrid-consolidation"></a>

### Hybrid consolidation

See [ADR-017](decisions/ADR-017.md) for screen-owned composers, client ownership, transport split, test-only aggregation and preserved compatibility paths.

A101 and A102 own independent product-specific calculated output summaries using the same generic renderer. The Life Policy layout starts empty; only a validated injected calculation response populates the mounted workflow result. A102 displays matching data without recalculation. The portal does not connect a live insurer calculation service. See [ADR-025](decisions/ADR-025.md).

---

<a name="runtime-walkthrough"></a>

## Runtime walkthrough — current journey and API execution

See [A101 execution trace](reference/a101-execution-walkthrough.md#a101-execution-walkthrough) for file/function input/output details and [persistence-gated workflow](reference/workflow-and-interactions.md#persistence-gated-workflow) for the full acknowledgement and retry contract.

| Stage | Owner | Output |
| --- | --- | --- |
| Authorized entry | Portal access/context.ts | Verified server context and allowlisted browser context |
| Active screen | Catalogue manager and screen-owned composer | Only current configuration and prepared view |
| Product binding | Product UI provider | Effective options, validation, defaults and executable extensions |
| START | ScreenRuntime and local definition | Ready data or recoverable error |
| NEXT / BACK / EDIT / SUBMIT | Local actions and ApplicationWorkflow | Typed event, existing server action request, committed acknowledgement |
| Response | advanceApplication | Only destination screen resolved and composed |
| Navigation | ApplicationWorkflow | Verified view + immutable draft/review or receipt |

A101–A103 share one route; no direct browser submission adapter. Each transition uses a single browser Server Action POST. Server-side authorization and the existing backend transition remain separate necessary operations. A102 submission uses useScreenActions, not a duplicate mutation controller. The persistence lock and exact pending retry remain independent safety checks. A104 optional count streams independently and returns an unavailable status on failure; A105 START and refresh use the same typed Axios endpoint and authorized customer read. Refresh captures scope, maps validated customer DTOs into screen-owned rows, and applies them to mounted state through the existing action controller.

<a name="runtime-walkthrough--existing-bff-routes"></a>

### Existing BFF routes

Customer GET uses defineApi from portal/src/api/bff.ts and createApiExecutor from framework/request-pipeline. HTTP transport is Axios in the centralized browser and upstream clients; Next Server Actions remain the framework-native transition mechanism. Each request receives its own correlation ID, resolves authorized access, validates scope and permission, parses bounded inputs where applicable, invokes the stateless service and validates the upstream response. No shared request state or browser credentials treated as authorization. The direct applications POST and JSON workflow-transitions route are compatibility endpoints; neither drives the normal screen journey. Existing contracts remain unchanged. Direct and workflow services share configured registration field checks.

<a name="runtime-walkthrough--failure-and-recovery"></a>

### Failure and recovery

Invalid input or existing 400 rejection leaves the form available for correction. Timeout, malformed acknowledgement, lost response and uncertain commit retain the exact mounted request for explicit retry. Affected workflow view becomes inert while unresolved, but the shell remains usable. No automatic write retry or optimistic success. Reload recovery is deferred. Customer reads can retry, and stale reads are cancelled. Mandatory access/START failures remain safe blockers.

<a name="runtime-walkthrough--debugging"></a>

### Debugging

Trace portal route → authorized context → active configuration → composer → ScreenRuntime START. For writes trace local action → ApplicationWorkflow.persist → advanceApplication → workflowService → existing transport → verified acknowledgement → committed view. For BFF reads trace defineEndpoint → BrowserApiClient (Axios) → defineApi → request executor → authorization → service → upstream Axios → response schema → apiAction mapResponse/apply (refresh). Inspect request IDs and status, not secrets or customer payloads.
