# Enterprise UI Framework — current architecture

**Status:** unreleased V1 reference implementation, not production-approved. Current demo: 36 effective tenants × 2 products, five numbered screen views. Target scale of roughly 50 screens is a design goal, not a demonstrated production capacity. [Project status](project-status.md) separates implemented and open work.

## 1. System boundary

```mermaid
flowchart LR
    Browser[Browser: React screens] --> Next[Next.js portal / BFF]
    Next --> Backend[Spring Boot services]
    Backend --> Demo[In-memory demo customers]
    Config[Typed tenant and screen metadata] --> Next
    Config --> Export[Generated Java properties]
    Export --> Backend
```

Next.js handles authorized routes, server-rendered context/configuration and same-origin business APIs. The browser receives scoped data and renders React components. Spring Boot independently checks access and business policy. It stores a demo customer on submission; no real insurance application, quote, policy issuance or persistent draft is implemented.

## 2. Repository map and ownership

| Directory | Owner | Purpose |
| --- | --- | --- |
| `framework/core/contracts` | Platform | Generic typed contracts |
| `framework/configuration` | Platform | Scope hierarchy, immutable merge, composition, templates |
| `framework/client/screen-engine` | Platform | Screen entry, START, actions, transition guard helper |
| `framework/client/runtime` | Platform | Workspace operation client |
| `framework/design-system`, `framework/screen-templates` | Platform | Generic controls, providers, layout/frame/display primitives |
| `framework/server/request-pipeline`, `framework/server/http-client` | Platform | Request context, safe execution and transport |
| `workspace/apps/portal` | Development | Routes, session/access adapter, composition root and services |
| `workspace/screens` | Development | Numbered screens, local configuration, client/composition/actions |
| `workspace/workflows` | Development | Shared journey model, transition rules and mounted runtime |
| `workspace/screen-templates` | Development | Business template compositions, scoped adapters and renderer registry |
| `workspace/domains`, `workspace/products` | Development | Common party fields and product components |
| `workspace/tenants`, `workspace/shell` | Development | Policy, branding, workspace providers |
| `workspace/services/data-access`, `workspace/contracts` | Frontend/backend | Typed transport, Zod schemas and OpenAPI |
| `workspace/backend` | Backend | Java controllers, services, policy and demo repository |

Dependencies point from workspace toward framework. Framework must not import workspace business IDs or modules. Nx/ESLint and layout guards enforce declared boundaries; actual owner teams still need repository configuration. See [responsibility hierarchy](responsibility-hierarchy.md), [ownership](workspace-framework.md) and [developer change guide](developer-change-guide.md).

## 3. Technology and status

| Layer | Implemented baseline |
| --- | --- |
| Frontend | Next.js 16, React 19, TypeScript strict, Nx 22, MUI 7 |
| Forms and validation | React Hook Form and Zod 4 |
| Server state | Local React screen state for reads; TanStack mutation coordination; no retained inactive results |
| HTTP | Native fetch through scoped adapters and generic request pipeline |
| Localization | next-intl 4, demo menu translations |
| Backend | Spring Boot 3.5, Java 21, Maven |
| Tests | Node core tests, Vitest, RTL, MSW, Storybook, Playwright, Spring tests |

Version ranges are the V1 development baseline, not a security or support guarantee. Exact dependency reproducibility and production tooling are deferred in [future scope](future-scope.md). Technology alternatives and historical reasoning remain in ADRs and the archived revision below.

## 4. Screen construction

```mermaid
flowchart TD
    R[Authorized Next route] --> C[Server configuration snapshot]
    C --> H[Lazy product UI provider]
    H --> V[Executable variant + validation schema]
    V --> W[Workflow: form and navigation state]
    W --> S[ScreenRuntime: mandatory START]
    S --> U[Numbered screen React component]
    U --> T[Workspace template registry]
    T --> F[Shared domain / product fields]
    F --> D[Framework design system / MUI]
```

The application route is shared by A101 registration, A102 confirmation and A103 completion; A104 dashboard and A105 customer search have their own routes. Read [A101 execution with inputs and outputs](a101-execution-walkthrough.md) for concrete values and file paths. [Screen actions](screen-actions.md) defines the mandatory lifecycle and [conditional flow](conditional-screen-flow.md) describes live presentation.

A101 validates and emits an outcome, the workflow freezes the snapshot and selects A102. A102 owns acknowledgement and submission. Only the workflow accepts a valid receipt for the current snapshot and selects A103. No new generic workflow registry, screen-action registry or runtime rule language.

## 5. Configuration and variation

| Need | Use |
| --- | --- |
| Branding or business policy | Tenant definition |
| Coverage, design capability, eligibility | Product definition |
| Screen label, layout, component props, exceptional structure | Owning screen metadata |
| Common fields | Shared domain component |
| Product-only fields | Product component and paired review projection |
| Live UI condition | React or local typed conditional presentation |
| Journey transition | Owning workflow |

The server resolves common → product → each tenant ancestor → ancestor/product layers; mandatory restrictions are protected. It passes an immutable route-specific snapshot to the client. The client binds actual components in the selected lazy host. Screen-local descriptors replace older tenant-owned presentation and global indexes. Only minimal scope identity TypeScript and authoritative Java policy properties are generated; no application configuration JSON or generated global screen registry.

References: [typed configuration](typed-configuration.md), [screen metadata](screen-owned-configuration.md), [composition](screen-composition.md), [templates](screen-templates.md), [component IDs](component-catalogue.md).

## 6. Runtime state and resource isolation

| Resource | Lifetime |
| --- | --- |
| Static definitions and finite lookup indexes | Module initialization, read-only; resolved configuration is per execution |
| Browser API client and stateless server services | Module instance; never hold request-specific values |
| QueryClient, theme, shell state | Mounted authorized workspace |
| Draft form, panels, review snapshot and navigation | Mounted application workflow |
| Screen context and START result | Mounted screen entry |
| HTTP request ID, verified identity and permissions | Individual request |
| Dynamic presentation | Mounted screen/component only |

Scope keys incorporate tenant, product, user, locale, permission set, configuration version and ancestry as applicable. Protected pages own workspace providers; leaving a route unmounts its state, while scope switches remount workspace/workflow state. A101–A103 remain one route and preserve the journey. No customer draft in localStorage or global configuration cache. Cancellation prevents stale client updates; it cannot guarantee rollback of an accepted write.

## 7. Protected HTTP request execution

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

Sources: [BFF adapter](../workspace/apps/portal/src/api/bff.ts), [services](../workspace/apps/portal/src/api/services.ts), [browser data access](../workspace/services/data-access/src/index.ts), [server data access](../workspace/services/data-access/src/server.ts), [OpenAPI](../workspace/contracts/openapi.yaml). Context is independently constructed per request and passed to dependency-injected service functions; no mutable request fields in services. API route/session endpoints have separate lifecycles. The demo access adapter is local-only and must be replaced for production.

Validation exists at UI, BFF and Java boundaries; frontend UI rules are not authorization and the demo backend is not equivalent to full Life schema validation. Never treat an uncertain response as a confirmed failed write or auto-retry submissions. Durable idempotency remains open.

## 8. Performance and resilience

- Route-specific static snapshots and screen-local indexed merges; no runtime configuration caching.
- Lazy product UI providers and deferred A102/A103 definitions; idle preloading does not execute START.
- Screen-owned customer data lifetime, streamed dashboard count, no bulk speculative scope prefetch.
- Per-process upstream admission, timeout, safe error handling, request correlation.
- Measure a production build, not development compilation; no production capacity or latency claim.

See [first-render performance](first-render-performance.md) and [hierarchical load testing](hierarchical-performance.md) for commands and limits.

## 9. Production gaps and design governance

Real identity and access integration, complete business model and insurer quote contracts, persistent isolation/storage, backend rule parity and idempotency, telemetry, accessibility, reproducible dependencies and deployment approval remain open. [Project status](project-status.md) is the current list. [Future scope](future-scope.md) is the deferred engineering backlog. [System design methodology](system-design-methodology.md) defines required design evidence; [architecture charter](architecture-charter.md) defines proposed acceptance goals.

Do not introduce a new abstraction for routine tenant/product/screen changes without a demonstrated need. A material architecture decision belongs in the [ADR register](decisions/README.md).

## Historical reference

The previous 23-chapter architecture handbook mixed the original starter, technology alternatives, and successive implementation notes. Its full text is preserved in [Git history at the pre-refactor main commit](https://github.com/ketanlotake/enterprise-ui-framework/blob/d3a44191b7f06ed3a3e8b0df5c48c44509c012ed/docs/architecture.md). It is historical, not current implementation guidance. Verification milestones remain in [VERIFICATION.md](../VERIFICATION.md).

## Stateless execution
See [ADR-015](decisions/ADR-015.md) and [coding standards](coding-standards.md). Configuration results are independently resolved; immutable source indexes are shared. Server access checks remain independent at route boundaries. No application-managed cache of completed business results; browser state lives only with its mounted screen/journey.

Functions, classes and factory-created services are valid implementations under the same statelessness and explicit dependency rules. No functional-first mandate. Business data, context, credentials and drafts must not be persisted in browser localStorage or sessionStorage. See the coding standards for industry principles versus project decisions.

## Authorized page ownership
See [ADR-016](decisions/ADR-016.md). Protected pages resolve access once, use an explicit browser context projection, and compose the page-scoped provider with WorkspacePage. The root layout retains main-brand chrome. A shared server-only access operation is also called independently by protected APIs; no result is reused across requests. Application branding comes from the already-resolved policy. WorkflowScreen centralizes provider composition; each screen retains typed input, START and its own actions. Transport validation maps malformed successful responses to safe 502 errors.
