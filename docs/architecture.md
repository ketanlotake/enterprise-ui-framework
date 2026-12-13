# Enterprise Multi-Tenant UI Framework
## Architecture, technical design and developer handbook

| Document property | Value |
| --- | --- |
| Status | Proposed production architecture; reference starter implemented |
| Revision | 3.0 |
| Scope | Next.js frontend platform and Spring Boot integration |
| Target scale | 50 shared business screens, multiple products and tenants, multiple development teams |
| Deployment decision | Modular monolith first; independently deployable applications when justified |
| Reference implementation | Two tenants, two products, three screen types |
| Audience | Architects, platform engineers, product developers, backend engineers, QA and technical leads |

> **Architecture direction:** [Five-year architecture charter](architecture-charter.md) sets the code-first lightweight direction, change fan-out and production acceptance goals for future work. Older recommendations remain design history; the charter does not change current runtime behavior.

> **Read this first:** This document consolidates the architecture, framework abstraction, sample implementation and development standards. "Current" describes the reference starter. "Target" describes the recommended production design. Proposed APIs and infrastructure are not claims of existing implementation. The starter is not production-ready.

> **Screen runtime design note:** [Chapter 22](#22-screen-runtime--revised-design-and-implementation) is the current implementation reference and supersedes earlier implementation descriptions. The earlier chapters retain the original design history.

> **Hierarchical tenancy design note:** [Chapter 23](#23-hierarchical-tenancy-and-performance) and the [detailed hierarchy guide](hierarchical-performance.md) describe the current hierarchical implementation. Older chapters retain design history.

> **Current composition note:** [Screen composition](screen-composition.md) supersedes the original resolver, renderer and slot examples in chapters 8–11 and 22. Those examples are retained as design history; the legacy implementation files have been removed.

> **Current lifecycle note:** [Mandatory screen START and workflow-owned navigation](screen-actions.md) supersedes earlier screen runtime/action examples. The current business workflow selects destinations from typed outcomes; components own ordinary API operations. No global action registry or general workflow DSL is introduced.

## Contents

1. [Executive summary](#1-executive-summary)
2. [Requirements and architecture drivers](#2-requirements-and-architecture-drivers)
3. [Architecture decisions](#3-architecture-decisions)
4. [System and deployment architecture](#4-system-and-deployment-architecture)
5. [Technology stack](#5-technology-stack)
6. [Repository and module structure](#6-repository-and-module-structure)
7. [Dependency governance and ownership](#7-dependency-governance-and-ownership)
8. [Framework abstractions and public contracts](#8-framework-abstractions-and-public-contracts)
9. [Tenant and product customization](#9-tenant-and-product-customization)
10. [Screen engine: implementation and lifecycle](#10-screen-engine-implementation-and-lifecycle)
11. [Worked example: insurance application](#11-worked-example-insurance-application)
12. [UI architecture and design system](#12-ui-architecture-and-design-system)
13. [State, validation and API integration](#13-state-validation-and-api-integration)
14. [Security and tenant isolation](#14-security-and-tenant-isolation)
15. [Performance, resilience and operations](#15-performance-resilience-and-operations)
16. [Testing and CI/CD](#16-testing-and-cicd)
17. [Developer handbook](#17-developer-handbook)
18. [Why this architecture and alternatives](#18-why-this-architecture-and-alternatives)
19. [Production roadmap and acceptance criteria](#19-production-roadmap-and-acceptance-criteria)
20. [Implementation status and references](#20-implementation-status-and-references)
21. [Technology selection — alternatives, trade-offs and recommendations](#21-technology-selection--alternatives-trade-offs-and-recommendations)
22. [Screen runtime — revised design and implementation](#22-screen-runtime--revised-design-and-implementation)
23. [Hierarchical tenancy and performance](#23-hierarchical-tenancy-and-performance)

---

## 1. Executive summary

Build an internal enterprise frontend development platform, not a collection of unrelated Next.js pages. The platform provides the application shell, tenant context, authentication integration, authorization conventions, shared design system, screen composition, API integration, testing tools and architectural rules. Product teams contribute business features through stable public contracts and extension points.

The recommended design is a **hybrid, configuration-driven, feature-oriented modular monolith** in an Nx workspace. Next.js handles routing, server rendering and the Backend for Frontend (BFF); Spring Boot owns authoritative business rules, authorization and data isolation. React composition is the default for business UI. A small, typed configuration engine is used only when multiple versions of a screen have a substantially shared structure.

The design goal is that the next developer can build the 101st screen without studying the previous 100 screens. Developers should learn the public framework APIs and their own business domain rather than reimplementing authentication, theming, caching, loading or tenant selection.

~~~mermaid
flowchart TB
    Teams["Product and tenant developers"]
    Public["Public contracts, templates and extension APIs"]
    Runtime["Framework runtime and generic services"]
    Tech["Next.js / React / MUI / Query / Forms"]
    API["Spring Boot APIs"]
    Teams --> Public --> Runtime --> Tech --> API
~~~

## 2. Requirements and architecture drivers

| Driver | Design response |
| --- | --- |
| 100 screens across 10 products | Feature modules, reusable sections, screen templates and predictable routing |
| Common functionality across products | Shared business-domain libraries, not copied product code |
| Tenant branding and behavior | Theme tokens, entitlements and scoped configuration extensions |
| Tenant-product combinations | Deterministic composition with narrowly scoped exceptions |
| Many concurrent developers | Public exports, Nx boundaries, ownership, generators and CI |
| Long-term readability | Small modules; explicit dependencies; no global conditional maze |
| Security | Authoritative Spring Boot access checks; scoped caches and credentials |
| Scalability | Route-level loading, stateless application replicas where feasible, measured performance |
| Changeability | Adapter boundaries, typed contracts and targeted regression tests |

Functional scope includes navigation, customer views, forms, tables, workflow actions, error/loading states and authorized product selection. Non-functional requirements include accessibility, testability, observability, localization, availability and security.

Assumptions: products initially share a release process and design system; tenant differences are usually declarative or limited extensions; Spring Boot is the system of record. If tenant contracts require isolated infrastructure or separate release cycles, review the deployment decision. The actual number of tenants, traffic profile, latency/availability targets and staffing are not yet specified; establish these with stakeholders.

## 3. Architecture decisions

| ID | Decision | Rationale and trade-off |
| --- | --- | --- |
| ADR-01 | One Next.js deployable, modular Nx workspace | Independent code ownership without distributed frontend integration overhead; releases remain coordinated |
| ADR-02 | React composition over class inheritance | Natural React model; small reusable components and explicit props |
| ADR-03 | Typed configuration for structural variations only | Reduces duplicated screens; avoid a custom programming language in JSON |
| ADR-04 | Application composition root owns registration | Core framework never imports concrete products or tenants |
| ADR-05 | Thin BFF with Spring Boot authority | Centralized frontend session and API integration; extra HTTP hop for browser requests |
| ADR-06 | Server-safe and client-only boundaries | Protect secrets and minimize browser bundle; React interactivity remains client-side |
| ADR-07 | Domain-specific shared features | Reuse business capabilities without creating a giant shared folder |
| ADR-08 | Separate state by lifetime and ownership | Query cache, forms, URL and UI state have distinct responsibilities |
| ADR-09 | Internal design system on MUI | Consistent UI and accessibility; wrap selectively, not every library API |
| ADR-10 | Enforce architecture through automated checks | Reduces accidental dependencies; requires maintained project tags and CI |

A decision changes when evidence changes. For example, extract a product into its own Next.js app if independent release, runtime ownership or isolation is required and the benefits outweigh integration costs.

## 4. System and deployment architecture

### 4.1 Logical system architecture (target)

~~~mermaid
flowchart TB
    subgraph Users["Tenant workspaces"]
      A["Tenant Alpha users"]
      B["Tenant Beta users"]
      C["Other tenant users"]
    end
    A --> Edge["HTTPS ingress / load balancer"]
    B --> Edge
    C --> Edge
    Edge --> Shell
    subgraph Next["Next.js application — modular monolith"]
      Shell["App Router, session, layout and navigation"]
      Server["Server-side context / authorization adapter"]
      Compose["Application composition root"]
      Core["Screen engine, contracts and extension resolver"]
      Products["10 product modules / 100 screens"]
      Tenants["Tenant configurations and extensions"]
      Domains["Shared business domains"]
      UI["Design system and screen templates"]
      BFF["Route handlers / BFF"]
      Adapter["Server-only API adapter"]
      Shell --> Server
      Server --> Compose
      Compose --> Core
      Compose --> Products
      Compose --> Tenants
      Products --> Domains
      Tenants --> Domains
      Domains --> UI
      Core --> UI
      Shell --> BFF
      Server --> Adapter
      BFF --> Adapter
    end
    IdP["OIDC identity provider"] -.-> Server
    Adapter -->|HTTPS REST| Security
    subgraph Spring["Spring Boot backend"]
      Security["Spring Security and tenant/product authorization"]
      Controllers["REST controllers"]
      Services["Business services and validation"]
      Repository["Tenant-aware repositories"]
      Security --> Controllers --> Services --> Repository
    end
    Repository --> DB[("Persistent database")]
    Services -.-> Cache[("Optional Redis")]
    Services -.-> Storage[("Optional object storage")]
~~~

Solid lines represent logical interactions, not a requirement that every box be a network service. The identity provider, ingress, persistent database, Redis and object storage are production proposals; the sample uses loopback Spring Boot and in-memory storage.

### 4.2 Deployment

Initially build a single versioned Next.js artifact and a separate Spring Boot artifact. Next.js libraries are code boundaries, not deployed services. Scale Next.js replicas independently of Spring Boot. Keep user state out of process-global mutable stores; use a production session strategy compatible with replicas. Introduce a shared cache only for demonstrated needs and never share sensitive responses across tenants.

Environment-specific configuration, backend credentials and OIDC tokens are server-only. Use a secrets manager; do not put secrets in NEXT_PUBLIC environment variables. Develop and test with isolated environments and synthetic data. Kubernetes/containers are reasonable deployment options, not requirements.

### 4.3 Browser versus server

Next.js Server Components are suitable for server-side data access and noninteractive output. Client Components handle events, local state, form interactions and browser-side queries. Initial server rendering calls the server-only adapter directly rather than making an HTTP request to the application's own BFF. Browser mutations and interactive reads use same-origin BFF routes. Never serialize server secrets or arbitrary executable component functions through the server/client boundary.

## 5. Technology stack

| Layer | Choice | Responsibility |
| --- | --- | --- |
| Application | Next.js App Router / React | Routing, rendering, layouts, route handlers |
| Language | TypeScript strict | Compile-time contracts |
| Workspace | Nx + pnpm | Project boundaries, task graph, caching and consistent tooling |
| Design system | MUI, organization-owned tokens | Accessible primitives, branding and UI consistency |
| Forms | React Hook Form + Zod | Form state and runtime validation |
| Server state | TanStack Query | Interactive fetches, caching, mutation state |
| UI state | React state; scoped store only if justified | Transient cross-component interaction |
| Localization | next-intl | Translation and formatting |
| API contract | OpenAPI, typed adapters | Backend/frontend compatibility; generated clients as a target |
| Authentication | OIDC/OAuth 2.0 + Spring Security | Production identity and resource authorization |
| Testing | Node tests, Vitest, RTL, MSW, Playwright, JUnit | Pure logic through end-to-end workflows |
| Component catalogue | Storybook | Documentation and isolated UI development |
| Quality | ESLint, Prettier, CODEOWNERS | Code and dependency standards |
| Observability | OpenTelemetry (target) | Trace correlation, metrics and diagnostics |

Version ranges are in [package.json](../package.json) and [backend/pom.xml](../backend/pom.xml). Do not assume these are current secure versions. Review upgrades, pin tools, and commit a lockfile before a production baseline.

## 6. Repository and module structure

### 6.1 Current reference starter

~~~text
enterprise-ui-framework/
├── apps/portal/
│   ├── app/
│   │   ├── login/ and select/
│   │   ├── [tenant]/[product]/
│   │   │   ├── layout.tsx
│   │   │   ├── page.tsx
│   │   │   ├── customers/page.tsx
│   │   │   ├── application/page.tsx
│   │   │   ├── loading.tsx
│   │   │   └── error.tsx
│   │   └── api/
│   ├── src/
│   │   ├── application-composition.tsx
│   │   ├── context.ts
│   │   ├── session.ts
│   │   └── bff.ts
│   └── proxy.ts
├── libs/
│   ├── platform/
│   │   ├── context/
│   │   ├── screen-engine/
│   │   └── shell/
│   ├── design-system/
│   ├── shared/screen-templates/
│   ├── domains/customer/
│   ├── domains/application/
│   ├── products/life/
│   ├── products/health/
│   ├── tenants/
│   └── data-access/
├── backend/
├── contracts/openapi.yaml
├── tools/
├── tests/
├── e2e/
├── .storybook/
├── .github/
└── docs/architecture.md
~~~

### 6.2 Target organization at scale

Expand the existing platform libraries rather than mechanically renaming the entire starter. Split platform authentication, product/tenant registration, permissions, error handling, localization and observability when responsibility or ownership warrants a boundary. Split domain libraries by business capability (customer, payment, documents, approval, notification). Split each product and tenant into scoped projects with public exports.

For a larger feature, use a consistent vertical slice:

~~~text
domains/customer/
  src/
    features/customer-registration/
      CustomerRegistration.tsx
      useCustomerRegistration.ts
      customer.schema.ts
      CustomerRegistration.test.tsx
    ui/
      CustomerForm.tsx
      AddressForm.tsx
    data-access/
      customer.api.ts
      customer.queries.ts
      customer.mapper.ts
    model/
      customer.types.ts
      customer.rules.ts
    index.ts
  project.json
~~~

A small feature does not need all these files. Add a file when it separates a real responsibility. Avoid generic dumping grounds, deep imports and premature abstraction.

## 7. Dependency governance and ownership

### 7.1 Allowed dependency direction

~~~mermaid
flowchart TD
    App["Application routes and composition root"]
    P["Product modules"]
    T["Tenant extension modules"]
    D["Shared domain features"]
    E["Platform engine and contracts"]
    U["Shared templates / design system"]
    A["Data access"]
    F["Foundation types / context"]
    App --> P
    App --> T
    App --> E
    P --> D
    T --> D
    P --> E
    T --> E
    D --> E
    D --> U
    D --> A
    E --> U
    E --> F
    U --> F
    A --> F
~~~

These are allowed categories, not mandatory imports. A primitive must not import a business API; a platform engine must not import concrete products. Life cannot import Health internals. Shared domains depend on stable contracts, not application routes. The composition root is the place that knows the concrete implementations.

### 7.2 Nx rules

The starter has both scope and type dimensions in [eslint.config.mjs](../eslint.config.mjs). Example project tags:

~~~json
{
  "name": "product-life",
  "tags": ["scope:life", "type:product"]
}
~~~

Illustrative rule:

~~~js
{
  sourceTag: "scope:life",
  onlyDependOnLibsWithTags: [
    "scope:life", "scope:domain", "scope:shared", "scope:platform"
  ]
}
~~~

Add matching constraints for every new product, tenant and layer; enforce public imports through package exports and lint rules. Run Nx graph and architecture lint in CI. These checks are configured in the starter, but the full dependency-installed lint run was not performed during generation.

### 7.3 Ownership

| Team | Owns |
| --- | --- |
| Platform | Context, session integration, runtime, public contracts, generators |
| Design system | Tokens, approved controls, patterns, accessibility |
| Domain | Shared business features, schemas and domain APIs |
| Product | Product workflows, coverage rules, screens and tests |
| Tenant customization | Branding and justified tenant-specific extensions |
| Backend | Business rules, auth, data isolation, API contract |
| QA / DevOps | Test strategy, pipeline, environment and deployment controls |

Assign real CODEOWNERS and protected-branch review rules. A shared contract change requires review by its owner and impacted consumers. Teams do not need to be one-to-one with products; size and ownership depend on staffing.

## 8. Framework abstractions and public contracts

### 8.1 What to abstract

| Level | Examples | Rule |
| --- | --- | --- |
| Technology | AppButton, AppField, API adapter, theme provider | Abstract organizational conventions, not every third-party function |
| Framework | Screen resolver, registry, context, permission evaluation, API scope | Business-independent infrastructure |
| Business | CustomerSection, PaymentSection, AddressSection | Share when business meaning and lifecycle are genuinely the same |
| Product / tenant | Coverage, employer requirement, distinct workflows | Remain in the owning module |

A library is called by business code; a framework also invokes business code through defined extension points (inversion of control). The screen runtime renders registered components; developers provide the content and behavior. React and Next.js already own their execution lifecycles. Our internal framework should extend these conventions rather than invent a second rendering system.

~~~mermaid
flowchart TB
    Dev["Developer defines screen, feature or extension"]
    Pub["Public API / typed contracts"]
    Res["Resolve configuration and validate"]
    Reg["Component registry"]
    Runtime["Screen runtime / React"]
    Biz["Business components"]
    Dev --> Pub --> Res --> Runtime
    Reg --> Runtime
    Runtime -->|Renders| Biz
~~~

### 8.2 Current contracts (actual)

[Historical screen engine design; current resolver](screen-composition.md):

~~~ts
export interface SectionConfig {
  id: string;
  title: string;
}

export interface ScreenConfig {
  id: string;
  title: string;
  submitLabel: string;
  sections: readonly SectionConfig[];
}

export type Operation =
  | { kind: "insertAfter"; anchor: string; section: SectionConfig }
  | { kind: "remove"; id: string }
  | { kind: "rename"; id: string; title: string };

export interface ScreenOverride {
  title?: string;
  submitLabel?: string;
  operations?: readonly Operation[];
}
~~~

These values are serializable; the React component registry stays in the appropriate client module. The pure resolver can run without a DOM, a backend or Next.js. Keep it that way.

### 8.3 Target public API (proposed, not implemented)

As the framework matures, formalize small packages and export only supported interfaces:

| Proposed package | Public responsibility |
| --- | --- |
| @company/ui-core | Browser-safe context, providers and scope keys |
| @company/ui-screen | Screen contracts, declarative definitions and extensions |
| @company/ui-product / ui-tenant | Registration and capabilities |
| @company/ui-security | Permission evaluation and separate server integration |
| @company/ui-forms | Form conventions and error mapping |
| @company/ui-components | Stable design system controls |
| @company/ui-data-access | Scoped API clients and query conventions |
| @company/ui-next | Next.js adapter, server-only session/context functions |
| @company/ui-testing / ui-generators | Fixtures, scaffolding and contract tests |

Use existing workspace libraries until independent distribution or versioning is necessary. A proposed screen API can be implemented as a thin facade over the existing resolver:

~~~ts
// Proposed API: keep definitions data-only and validate on registration.
export function defineScreen(definition: ScreenConfig): ScreenConfig {
  if (!definition.id.trim()) throw new Error("Screen ID required");
  const ids = definition.sections.map(s => s.id);
  if (new Set(ids).size !== ids.length) {
    throw new Error("Duplicate section IDs");
  }
  return definition;
}

export function insertAfter(
  anchor: string, section: SectionConfig
): ScreenOverride {
  return { operations: [{ kind: "insertAfter", anchor, section }] };
}
~~~

Provide insertBefore, replaceSection and action extension only when real use cases justify them; add the operations to the typed contract and tests before exposing them. Prefer declarative operations over arbitrary extension functions for structural configuration, so validation, serialization and debugging are predictable.

If offering a generic component-based definition, confine it to the same client module and do not pass component functions across the RSC boundary. Use a separate data-only manifest for server permissions and routing.

### 8.4 Public versus internal modules

~~~text
platform/screen-engine/src/
  contracts/      # types and versioned schema
  public/         # supported definition/extension APIs
  internal/       # resolver, registry validation, diagnostics
  index.ts        # explicit public exports
~~~

This is the target organization; the current files are flatter. Internal implementation can evolve without forcing every product developer to change. Use semantic versioning or coordinated workspace migration for breaking contracts. Avoid a universal form type spanning all products; use domain-specific types and compose validation schemas.

### 8.5 Design patterns and Spring Boot analogy

| Pattern | Application |
| --- | --- |
| Facade | Public framework API |
| Inversion of control | Runtime invokes registered components |
| Dependency inversion | Framework depends on contracts rather than products |
| Strategy | Product workflows and tenant policies |
| Composition / slots | Shared and variant sections |
| Registry | Resolve known IDs to components |
| Adapter | Next.js integration and HTTP client |
| Provider | Scoped app and form context |
| Factory | Scoped client creation |
| Template | Reusable screen layouts |
| Plugin-style modules | Build-time registered product/tenant modules |

| Spring ecosystem | Frontend conceptual equivalent |
| --- | --- |
| Spring MVC controller | Next.js page/route adapter |
| ApplicationContext | AppProvider (UI context, not a DI container) |
| Bean registration | Component and module registry |
| @RestController | Proposed defineScreen declaration |
| Service | Feature orchestration / domain logic |
| RestClient | Typed API adapter |
| DTO / Bean Validation | TypeScript contracts / Zod |
| Spring profiles | Tenant and product configuration |
| Maven modules / ArchUnit | Nx projects / dependency rules |
| Spring Initializr | Screen and product generators |

These are teaching analogies, not identical implementations.

## 9. Tenant and product customization

Separate tenant membership (security), product entitlement (business access), tenant branding (presentation) and feature configuration (UI variation). A tenant ID in a URL or cookie is only a requested scope, not authorization.

### 9.1 Composition order

~~~mermaid
flowchart TD
    Base["1. Shared base screen"]
    Product["2. Product override"]
    Tenant["3. Tenant override"]
    Pair["4. Tenant + product exception"]
    Check["5. Validate mandatory sections and registered IDs"]
    Result["Resolved screen"]
    Base --> Product --> Tenant --> Pair --> Check --> Result
~~~

Apply permissions and entitlements before authorizing a screen. UI feature filtering may hide optional functionality, but it must not override mandatory product requirements or backend authorization. Resolve structural edits by stable section IDs, not array indexes or blind deep merging. Later layers override scalar labels; operations execute in order. Two insertAfter operations with the same anchor place the later inserted section closest to the anchor; document this or use explicit anchors when ordering matters.

Configuration should be deterministic, immutable from the caller's perspective, and validated with actionable errors. Reject unknown anchors, duplicate IDs and missing mandatory sections. Validate registry completeness at startup or in composition tests, in addition to the renderer's fail-fast guard.

### 9.2 Select the least complex mechanism

| Variation | Preferred solution |
| --- | --- |
| Logo, colors, fonts | Theme tokens |
| Label or optional section | Typed configuration |
| New reusable section | Component + registered extension |
| Product-specific calculation or workflow | Product strategy / explicit React composition |
| Distinct tenant/product workflow | Scoped exception or dedicated screen |
| Completely unique screen | Ordinary React with shared platform conventions |

Do not implement every business requirement in a generic JSON language. If backend-managed configurations are introduced, use a versioned schema, approved IDs, validated operations, audit history and rollback; never evaluate downloaded JavaScript.

### 9.3 Reuse model

For five tenants and 100 product screens, cloning each screen would imply up to 500 screen implementations. Shared bases could keep the baseline at 100 screens plus configuration and extensions. That is an illustrative duplication count, not a measured reduction in effort. Some genuinely different workflows still need separate screens.

## 10. Screen engine: implementation and lifecycle

### 10.1 Pure resolver (abridged current algorithm)

~~~ts
export function resolveScreen(
  base: ScreenConfig,
  layers: readonly ScreenOverride[],
  required: readonly string[] = []
): ScreenConfig {
  const sections = base.sections.map(s => ({ ...s }));
  const unique = () => {
    if (new Set(sections.map(s => s.id)).size !== sections.length) {
      throw new Error("Duplicate section IDs");
    }
  };
  unique();
  let title = base.title;
  let submitLabel = base.submitLabel;

  for (const layer of layers) {
    title = layer.title ?? title;
    submitLabel = layer.submitLabel ?? submitLabel;
    for (const op of layer.operations ?? []) {
      const id = op.kind === "insertAfter" ? op.anchor : op.id;
      const index = sections.findIndex(s => s.id === id);
      if (index < 0) throw new Error("Unknown section: " + id);

      switch (op.kind) {
        case "insertAfter":
          sections.splice(index + 1, 0, { ...op.section });
          break;
        case "remove":
          sections.splice(index, 1);
          break;
        case "rename":
          sections[index] = { ...sections[index]!, title: op.title };
          break;
      }
      unique();
    }
  }
  for (const id of required) {
    if (!sections.some(s => s.id === id)) {
      throw new Error("Required section missing: " + id);
    }
  }
  return { id: base.id, title, submitLabel, sections };
}
~~~

The actual source is [current composition resolver](../framework/configuration/src/composition.ts). This algorithm contains no insurance-specific conditions or tenant identifiers. Mandatory IDs are provided by the composition root. Keep backend authorization independent of this resolver.

### 10.2 Generic renderer (current)

~~~tsx
"use client";

import type { ComponentType } from "react";
import { FormSection } from "@company/screen-templates";
import type { ScreenConfig } from "./config";

export type SectionRegistry =
  Readonly<Record<string, ComponentType>>;

export function SectionRenderer({
  config, registry
}: { config: ScreenConfig; registry: SectionRegistry }) {
  return (
    <>
      {config.sections.map(section => {
        const Component = registry[section.id];
        if (!Component) {
          throw new Error("Missing section: " + section.id);
        }
        return (
          <FormSection key={section.id} title={section.title}>
            <Component />
          </FormSection>
        );
      })}
    </>
  );
}
~~~

See [current materialization](../framework/configuration/src/composition.ts). A product registry is assembled at the application root. At ten products, split the registries by product, use route-level loading and avoid eager imports of every product.

### 10.3 Lifecycle

~~~mermaid
sequenceDiagram
    participant U as Browser
    participant N as Next.js server
    participant S as Spring Boot
    participant C as React client
    U->>N: GET /beta/life/application
    N->>N: Resolve session and route identifiers
    N->>S: Fetch authorized workspace context
    S-->>N: Tenant, product, user, permissions
    N->>N: Check application:create
    N-->>U: Render page and client payload
    U->>C: Initialize scoped providers
    C->>C: Resolve base + product + tenant overrides
    C->>C: Validate and render registered sections
    U->>C: Fill and submit form
    C->>C: Validate input and set pending state
    C->>N: POST same-origin BFF
    N->>N: Validate session, origin and request
    N->>S: POST scoped request
    S->>S: Re-authorize and validate business rules
    S-->>N: Receipt or normalized error
    N-->>C: HTTP response
    C->>C: Show result and invalidate scoped query cache
~~~

This sequence spans server and client execution, not a single synchronous call stack. Initial read-only Server Components can fetch their data directly through the server adapter.

## 11. Worked example: insurance application

### 11.1 Requirements and screen composition

- Common: customer information, address, payment.
- Life: sum assured options 10m or 20m.
- Health: standard or premium coverage.
- Beta: employer information required; different submit label.
- Beta Health: combined title override.
- Alice can access both tenants/products in the demo. Bob can access Beta read-only.

~~~mermaid
flowchart LR
    subgraph AL["Alpha / Life"]
      A1[Customer] --> A2[Address] --> A3[Life coverage] --> A4[Payment]
    end
    subgraph BL["Beta / Life"]
      B1[Customer] --> B2[Address] --> B3[Employment] --> B4[Life coverage] --> B5[Payment]
    end
    subgraph AH["Alpha / Health"]
      C1[Customer] --> C2[Address] --> C3[Health coverage] --> C4[Payment]
    end
    subgraph BH["Beta / Health"]
      D1[Customer] --> D2[Address] --> D3[Employment] --> D4[Health coverage] --> D5[Payment]
    end
    classDef common fill:#d1fae5,stroke:#047857,color:#064e3b
    classDef product fill:#dbeafe,stroke:#2563eb,color:#1e3a8a
    classDef tenant fill:#ede9fe,stroke:#7c3aed,color:#4c1d95
    class A1,A2,A4,B1,B2,B5,C1,C2,C4,D1,D2,D5 common
    class A3,B4,C3,D4 product
    class B3,D3 tenant
~~~

Green = common; blue = product; purple = tenant. All four combinations reuse the same business sections instead of cloning a complete page.

### 11.2 Base and overrides (current, simplified)

~~~ts
const baseApplication: ScreenConfig = {
  id: "application",
  title: "New application",
  submitLabel: "Submit application",
  sections: [
    { id: "customer", title: "Customer information" },
    { id: "address", title: "Address" },
    { id: "payment", title: "Payment" }
  ]
};

const lifeOverride = {
  title: "Life insurance application",
  operations: [{
    kind: "insertAfter",
    anchor: "address",
    section: { id: "lifeCoverage", title: "Life insurance coverage" }
  }]
} satisfies ScreenOverride;

const betaOverride = {
  submitLabel: "Send for review",
  operations: [{
    kind: "insertAfter",
    anchor: "address",
    section: { id: "employment", title: "Employment information" }
  }]
} satisfies ScreenOverride;

const resolved = resolveScreen(
  baseApplication,
  [lifeOverride, betaOverride],
  ["customer", "address", "payment", "lifeCoverage", "employment"]
);
// customer → address → employment → lifeCoverage → payment
~~~

### 11.3 Component composition

~~~tsx
const registry = {
  customer: CustomerSection,
  address: AddressSection,
  payment: PaymentSection,
  lifeCoverage: LifeCoverage,
  healthCoverage: HealthCoverage,
  employment: EmploymentSection
};

return (
  <ApplicationScreen
    key={ctx.tenantId + ":" + ctx.productId + ":" + ctx.userId}
    ctx={ctx}
    config={resolved}
    registry={registry}
    policy={policy}
  />
);
~~~

The above is an excerpt; the actual [composition root](../apps/portal/src/application-composition.tsx) derives product and tenant policy, applies combination overrides and provides the required section IDs.

### 11.4 Thin page adapter

~~~tsx
export default async function Page({
  params
}: {
  params: Promise<{ tenant: string; product: string }>
}) {
  const { tenant, product } = await params;
  const ctx = await requirePermission(
    tenant, product, "application:create"
  );
  return <ApplicationComposition ctx={ctx} />;
}
~~~

The route authorizes on the server. No coverage-specific conditions belong in the route. The [server context adapter](../apps/portal/src/context.ts) verifies backend-returned scope and rejects mismatches.

### 11.5 Form section and feature orchestration

~~~tsx
// Simplified shared section using the sample form model.
function CustomerSection() {
  const { register, formState: { errors } } =
    useFormContext<ApplicationInput>();
  const { ref, ...field } = register("name");
  return (
    <AppField
      label="Full name"
      {...field}
      inputRef={ref}
      error={!!errors.name}
      helperText={errors.name?.message}
    />
  );
}
~~~

The feature owns the form, policy-driven schema and mutation. Child sections use a single FormProvider; they do not maintain disconnected duplicate form state.

~~~tsx
// Excerpt of application feature orchestration.
const methods = useForm<ApplicationInput>({
  resolver: zodResolver(schema),
  defaultValues
});
const cache = useQueryClient();
const mutation = useMutation({
  mutationFn: (input: ApplicationInput) => createApplication(ctx, input),
  onSuccess: () => cache.invalidateQueries({
    queryKey: ["customers", ...scopeKey(ctx)]
  })
});

return (
  <FormProvider {...methods}>
    <form onSubmit={methods.handleSubmit(data => mutation.mutate(data))}>
      <SectionRenderer config={config} registry={registry} />
      {mutation.isError && <p role="alert">Unable to save application.</p>}
      <AppButton type="submit" disabled={mutation.isPending}>
        {mutation.isPending ? "Submitting..." : config.submitLabel}
      </AppButton>
    </form>
  </FormProvider>
);
~~~

For production, compose narrower domain and product schemas, preserve field-level server errors and implement idempotency. The sample customer section is intentionally coupled to ApplicationInput; this should be refined before sharing it across unrelated workflows.

### 11.6 Source map

| Responsibility | Source |
| --- | --- |
| Route | [application/page.tsx](../apps/portal/app/%5Btenant%5D/%5Bproduct%5D/application/page.tsx) |
| Composition | [application-composition.tsx](../apps/portal/src/application-composition.tsx) |
| Shared form | [application domain](../libs/domains/application/src/index.tsx) |
| Customer and address | [customer domain](../libs/domains/customer/src/index.tsx) |
| Product sections | [Life](../libs/products/life/src/index.tsx), [Health](../libs/products/health/src/index.tsx) |
| Tenant policy | [tenant module](../libs/tenants/src/index.tsx) |
| Generic engine | [current composition](screen-composition.md) |
| API | [client](../libs/data-access/src/index.ts), [server](../libs/data-access/src/server.ts) |
| Backend | [controller](../backend/src/main/java/com/example/enterprise/PortalController.java), [service](../backend/src/main/java/com/example/enterprise/ApplicationService.java) |

The sample submission adds a customer record to the in-memory tenant/product list. It is a workflow demonstration, not a complete persisted insurance application.

## 12. UI architecture and design system

### 12.1 Reuse hierarchy

~~~mermaid
flowchart TB
    L5["L5: Screens — application, details, customers"]
    L4["L4: Product features — life/health coverage"]
    L3["L3: Domain sections — customer, address, payment"]
    L2["L2: Patterns — form section, table, page layout"]
    L1["L1: Primitives — button, field, select, typography"]
    L5 --> L4 --> L3 --> L2 --> L1
~~~

Higher-level components compose lower-level components; the lower-level component does not know its parent product. Product-specific features can also compose primitives directly. Atomic design helps presentation; it does not replace domain and tenant architecture.

### 12.2 Theme strategy

Maintain semantic tokens (primary, surface, text, spacing, radius, typography) and tenant-specific approved values. A tenant brand changes appearance without changing business logic. Use an organization-owned MUI provider, ensure correct server/client style integration, and test contrast and responsive behavior. Do not scatter raw tenant IDs and colors throughout product code.

~~~tsx
// Illustrative design-system wrapper.
export function AppButton(props: ButtonProps) {
  return <Button variant="contained" {...props} />;
}
~~~

Only wrap components where policy or consistent UX is needed. Keep native React/MUI escape hatches for specialized use; document the supported patterns and avoid wrapping every prop just to rename it.

### 12.3 Screen templates

| Pattern | Contents |
| --- | --- |
| Search/list | Filters, results, pagination, sort, action bar, loading/error/empty |
| Form | Sections, validation, required fields, submission feedback |
| Details | Summary, read-only fields, permissions and actions |
| Dashboard | Cards, charts and summary widgets |
| Wizard | Step navigation, validation, draft persistence |
| Master-detail | List selection and details panel |

The starter implements basic page, form-section, search/list and feedback patterns; the richer dashboard, wizard and master-detail templates are candidates. Add a template after repeated usage demonstrates its value. Allow slots or children rather than imposing a rigid structure.

### 12.4 Accessibility and localization

Use semantic landmarks, real labels, keyboard navigation, focus management, appropriate ARIA and screen-reader announcements for validation errors. Target WCAG 2.2 AA as a production acceptance goal; run automated axe checks and manual keyboard/screen-reader testing. MUI does not guarantee application accessibility by itself.

The starter demonstrates English/Japanese navigation translations. Move all user-facing copy into locale catalogs, format dates/numbers/currency by locale, and test translated layouts. Never use a translated label as a section identifier.

## 13. State, validation and API integration

### 13.1 State ownership

| Data | Owner |
| --- | --- |
| Component visibility / input interaction | useState / useReducer |
| Form draft and errors | React Hook Form |
| Interactive API responses | TanStack Query |
| Filters / pagination / shareable view | URL search parameters |
| Workspace identity and UI permissions | Read-only context/provider |
| Shared transient UI state | React state; scoped store only if needed |
| Session credentials | Server only |
| Durable business records | Spring Boot / database |

No global business-data store. Do not mirror Query state in a UI store. Keep provider and query-client lifetimes scoped to tenant/product/user, as the current shell does.

~~~ts
const scopeKey = (ctx: AppContext) =>
  [ctx.tenantId, ctx.productId, ctx.userId] as const;

const customerKey = (ctx: AppContext, filters: CustomerFilters) =>
  ["customers", ...scopeKey(ctx), filters] as const;
~~~

A cache key is not a security boundary. On logout, tenant switch or permission revocation, invalidate/remount scoped state and remove sensitive stale data as appropriate. Do not persist customer-query caches in local storage by default.

### 13.2 API layers

~~~mermaid
flowchart LR
    UI["Interactive React feature"] --> Q["TanStack Query / mutation"]
    Q --> Client["Typed browser API client"]
    Client --> BFF["Next.js same-origin route handler"]
    BFF --> Server["Server-only HTTP adapter"]
    RSC["Server Component"] --> Server
    Server --> Spring["Spring Boot REST controller"]
    Spring --> Service["Business service / repository"]
~~~

The BFF handles UI-specific session, request adaptation, input shape checks, error normalization and aggregation when beneficial. Spring Boot owns domain logic, transactions and authoritative validation. Avoid a generic arbitrary-URL proxy, and avoid calling your own route handler from a Server Component.

The sample server adapter uses an endpoint allowlist, an eight-second timeout and no-store requests. Production needs standardized correlation IDs, safe retry rules (idempotent operations only unless explicitly protected), cancellation, typed error codes, bounded payloads and consistent status mapping.

### 13.3 Proposed API-client abstraction

~~~ts
export interface ApiRequest {
  path: string; // Approved relative endpoint, not an arbitrary URL
  method?: "GET" | "POST" | "PUT" | "DELETE";
  body?: unknown;
}

export interface ApiClient {
  request<T>(request: ApiRequest, decode: (input: unknown) => T): Promise<T>;
}
~~~

A concrete fetch adapter owns transport behavior, while domain modules own endpoint contracts and decoders. Test using MSW or an injected mock. Preserve separate browser and server implementations. Prefer generated clients if they fit these contracts rather than layering unnecessary wrappers.

### 13.4 OpenAPI contract process

1. Spring Boot publishes a reviewed OpenAPI specification.
2. CI checks contract drift and compatibility with supported frontend releases.
3. Generate a TypeScript client and DTO types; integrate through the adapter boundary.
4. Map DTOs to UI models where the shape or meaning differs.
5. Validate untrusted responses at runtime with appropriate schemas.

The sample has [openapi.yaml](../contracts/openapi.yaml) and a generation command, but runs on hand-authored typed adapters and Zod schemas. Generated-client integration and drift checks are target work.

### 13.5 Validation

Zod/React Hook Form improve user feedback; they are not a security boundary. The BFF validates request shape. Spring Boot rechecks all business rules and permissions. Return stable field/error codes where practical, map errors to inputs and avoid leaking stack traces or backend internals.

## 14. Security and tenant isolation

### 14.1 Trust boundaries

| Concern | Frontend / BFF | Spring Boot / data |
| --- | --- | --- |
| Identity | Server-side session and token handling | Validate token issuer, audience, signature and expiry |
| Tenant membership | Resolve requested workspace, reject invalid scope | Authoritative membership verification |
| Product entitlements | Navigation and preliminary checks | Authoritative product access |
| Permission checks | Hide unavailable actions, authorize server routes | Check every protected read/write |
| Data isolation | Scope state, requests and caches | Enforce scoped repository queries and constraints |
| Input validation | Immediate feedback and shape validation | Mandatory business validation |

The browser is untrusted. A hidden button, route parameter, feature flag or tenant header cannot grant access. Authenticate and authorize each protected endpoint; verify access to the resource itself to prevent insecure direct object references. Do not trust a user ID supplied by the browser.

~~~mermaid
flowchart TD
    Req["Authenticated request + requested tenant/product"]
    Sess{"Valid session?"}
    Ent{"Membership and entitlement?"}
    Perm{"Action and resource authorized?"}
    Data["Scoped data operation"]
    Deny["Deny / safe error"]
    Req --> Sess
    Sess -->|Yes| Ent
    Ent -->|Yes| Perm
    Perm -->|Yes| Data
    Sess -->|No| Deny
    Ent -->|No| Deny
    Perm -->|No| Deny
~~~

### 14.2 Production identity

Replace the demo identity selector and shared-secret headers with OIDC authorization code + PKCE, secure server-side session/token storage, Spring Security OAuth2 resource-server validation and explicit tenant memberships. Remove demo login routes and ensure demo mode cannot run in production. Use HTTPS, Secure/HttpOnly cookies with suitable SameSite policy, CSRF protection for writes, secure logout and rotation. Never ship real credentials in the public repository.

### 14.3 Persistent data isolation

Choose isolation appropriate to regulation and business risk: shared tables with tenant IDs and composite keys, schema-per-tenant or database-per-tenant. Apply scope to reads, writes, joins, unique constraints, background jobs, object storage and audit records. Add migrations, backups, retention and deletion policies. Database-level row policies can be a defense in depth where supported. Test cross-tenant access even when the attacker knows resource IDs.

Use private/no-store responses for sensitive data by default, include scope in cache keys, and ensure CDN/reverse proxy never caches personalized content publicly. Add request limits, rate limits, idempotency for submissions, concurrency handling, safe error responses and audit logs with sensitive-data redaction.

## 15. Performance, resilience and operations

### 15.1 Performance strategy

- Prefer server rendering where interactivity is not required; minimize client-only boundaries.
- Split product registries and routes; lazily load heavy tables, charts or editors when justified.
- Paginate and filter large datasets on the backend. Do not load every record into the browser.
- Avoid serial API waterfalls: parallelize independent reads safely; aggregate only where useful.
- Use appropriate stale times and invalidation instead of globally caching sensitive data.
- Measure bundle size, hydration, interaction latency, API P95/P99 latency, memory and throughput before tuning.
- Use horizontal scaling, bounded timeouts and resource budgets; size backend and database using load tests.

The number of screens alone does not predict runtime capacity. A BFF can improve orchestration and encapsulation but adds work and network overhead; benchmark representative journeys rather than assuming Node.js is faster than Spring Boot.

### 15.2 Errors and resilience

Define a standard error envelope with an error code, safe message, optional field errors and correlation ID. Handle loading, empty, failure, unauthorized and retry states consistently. Use Next.js error boundaries and targeted React boundaries. Never automatically retry a non-idempotent submission unless idempotency is enforced. Propagate deadlines through downstream calls. Maintain a rollback strategy for application and config releases.

### 15.3 Observability (target)

Instrument BFF and Spring Boot with OpenTelemetry. Propagate trace context and request IDs. Capture request latency, error rates, saturation, downstream failures and client performance. Use structured logs with PII redaction and bounded metric cardinality; avoid raw customer IDs in metrics. Define SLOs and alert thresholds with operations and business owners. Add health/readiness endpoints, deployment checks and incident runbooks. No production tracing infrastructure is implemented in the starter.

## 16. Testing and CI/CD

| Level | What to verify |
| --- | --- |
| Pure resolver tests | Override precedence, duplicate IDs, missing anchors, mandatory sections, base immutability |
| Component tests | Shared section behavior, labels, validation, loading and accessibility |
| Composition tests | All supported tenant/product screen definitions resolve; registry completeness |
| API tests | Request and response contracts, status handling, mock errors |
| Backend integration | Authoritative permissions, tenant isolation, validation and persistence |
| End-to-end | Representative workflows across tenants, products and roles |
| Visual regression | Tenant theme, responsive layout, translated UI |
| Load/security tests | Representative traffic, resource budgets, session and access boundaries |

Test structural configuration combinations exhaustively when inexpensive. Run representative critical E2E journeys; do not blindly duplicate every browser test for every tenant. Cross-tenant security cases must be explicit.

~~~mermaid
flowchart TD
    PR["Pull request / push"]
    L["Lint + Nx dependency rules"]
    TS["Strict TypeScript and contract checks"]
    Unit["Core, unit, component tests"]
    Build["Affected builds / Storybook"]
    Integration["Spring Boot integration"]
    Browser["Playwright + accessibility/visual checks"]
    Review["CODEOWNERS and required reviews"]
    Deploy["Deploy, smoke test, monitor and rollback"]
    PR --> L --> TS --> Unit --> Build --> Integration --> Browser --> Review --> Deploy
~~~

The reference CI workflow contains lint, typecheck, tests, builds, Storybook, backend tests and Playwright commands. Protected branches, visual/accessibility gates, dependency scanning, API drift checks, deployment and rollback are target additions; the diagram is a recommended pipeline, not a claim all steps run today.

Before production, review toolchain versions, commit a reviewed lockfile, use reproducible installs and scan dependencies/secrets. Inspect [verification results](../VERIFICATION.md) rather than assuming CI passes.

## 17. Developer handbook

### 17.1 Create a screen

1. Identify the owner: shared business domain, product feature or tenant exception.
2. Scaffold the screen using the workspace generator.
3. Expose it via its owning project's public entry point. Avoid deep imports.
4. Add a thin Next.js route, require the necessary server-side permission and enforce product access.
5. Use standard templates and design-system controls. Compose domain sections.
6. Add configuration only for true structural variations; otherwise use ordinary React.
7. Implement a typed domain API and query/mutation; validate input on frontend and backend.
8. Add navigation metadata and permission checks.
9. Write component, composition and security tests; update critical E2E coverage.
10. Run lint/typecheck/test/build, obtain owner review and document new public contracts.

~~~bash
pnpm generate:screen life policy-details
# Or the equivalent Nx target:
pnpm exec nx run workspace-tools:generate-screen --product=life --name=policy-details
~~~

The current generator creates component, export and test files. Routing, entitlements and registration are explicit follow-up steps. Expand generators only after stable conventions are proven.

### 17.2 Create a product or tenant

**Product:** create a tagged library, declare product identity and screen capabilities, compose shared domains, register product-specific sections and schema/policy, add backend entitlements and tests. Update Nx constraints and ownership; never import another product's internals.

**Tenant:** add branding tokens, supported product entitlements, optional extensions and configuration tests. Apply tenant/product exceptions only when a more general configuration is insufficient. Add backend membership and mandatory rule enforcement. At scale, separate tenant modules and manifests rather than growing one central file.

### 17.3 Where to change code

| Requirement | Primary owner |
| --- | --- |
| Add phone number to shared customer form | Customer domain, corresponding contract and backend |
| Add Life beneficiary fields | Life product |
| Add Health hospital options | Health product |
| Make employer mandatory for Beta | Tenant policy, extension and backend |
| Change all button styles | Design system |
| Add a screen layout | Shared templates after proven reuse |
| Add configuration operation | Screen engine contracts/resolver/tests |
| Change token/session transport | Platform server integration |
| Add permanent business rule | Spring Boot |

Change the responsible module first, and test impacted consumers. Centralized components reduce duplicate implementation but can increase change impact; require regression coverage and review for shared contracts.

### 17.4 Code review checklist

- Is the code in the right owning module? Are imports allowed?
- Is the abstraction simpler than the repeated code it replaces?
- Does generic infrastructure avoid concrete business dependencies?
- Is tenant scope preserved in queries, caches, state and backend calls?
- Are browser/server boundaries and secrets protected?
- Is authorization independently enforced at the backend?
- Are form data, loading, errors, keyboard behavior and localization handled?
- Are contracts, tests and public documentation updated?

### 17.5 Local commands

See [README](../README.md) for prerequisites, environment setup and backend/frontend startup. Useful commands:

~~~bash
pnpm install
pnpm dev
pnpm lint
pnpm typecheck
pnpm test:core
pnpm test
pnpm build
pnpm storybook
pnpm exec nx graph
pnpm exec playwright install chromium
pnpm test:e2e
mvn -f backend/pom.xml test
~~~

Start Spring Boot before E2E tests. Use local demo data only.

## 18. Why this architecture and alternatives

### 18.1 The reasoning

The architecture separates different reasons for change: branding belongs to tenants, product behavior belongs to products, shared business meaning belongs to domains, presentation belongs to the design system, transport belongs to API adapters, and lifecycle/security conventions belong to the platform. This reduces coupling and improves cohesion.

It applies SOLID in a functional React style: single-purpose components and modules, extensions without modifying the generic renderer, compatible component contracts, focused interfaces and dependencies on abstractions. It does not require class inheritance or an enterprise-style DI container.

A simple conditional inside a product feature is not bad. The problem is scattering tenant-by-product combinations across hundreds of screens. Configuration centralizes repeated structural differences; ordinary React remains available when behavior truly differs.

### 18.2 Alternatives

| Approach | Advantage | Limitation for this application |
| --- | --- | --- |
| Conventional Next.js folders | Low initial overhead | Weak ownership and dependency controls without extra conventions |
| Feature-based architecture | Good business organization | Needs explicit product/tenant customization rules |
| Atomic design alone | Excellent presentation reuse | Does not solve multi-product domain ownership |
| Feature-Sliced Design | Explicit layer and dependency conventions | Must be adapted for tenant/product extension strategy |
| Fully JSON-driven UI | Flexible simple layouts | Complex workflows become hard to reason about and debug |
| Micro-frontends | Independent deployments | Distributed dependencies, navigation, authentication and integration complexity |
| Hybrid modular monolith | Clear ownership, shared platform, low deployment complexity | Requires governance, platform investment and coordinated releases |

Development independence is not the same as deployment independence. Start with isolated Nx modules and one deployable Next.js application. Reconsider multiple apps or micro-frontends when independent releases, stronger runtime isolation or ownership requirements justify it. The recommended approach is a reasoned fit for the stated requirements, not a universally proven best architecture.

### 18.3 Avoid over-engineering

Do not wrap every hook, use one enormous form model, put all business data in a client UI store, create a global registry containing every product, force unique screens through the resolver, or turn the BFF into a second business backend. Keep the platform small; evolve abstractions from demonstrated repeated needs.

## 19. Production roadmap and acceptance criteria

| Phase | Deliverable | Exit criteria |
| --- | --- | --- |
| 1. Baseline | Workspace, strict TS, boundaries, build | Clean reproducible installs; lint/typecheck/build pass |
| 2. Security | Real identity, entitlements, scoped sessions and data | Cross-tenant and role-based security tests pass; no demo auth |
| 3. UI foundation | Design tokens, templates, accessible controls | Approved catalogue and representative accessibility/visual checks |
| 4. API foundation | Contract generation, errors, tracing and persistence | Contract drift checks; scoped persistence and integration tests |
| 5. Pilot | Two contrasting products and two tenants | All supported configurations resolve; critical E2E journeys pass |
| 6. Developer experience | Public contracts, generators, ownership | New developer can scaffold and implement a feature using documented APIs |
| 7. Expansion | Remaining products/screens | Per-product test and bundle budgets; representative workflows approved |
| 8. Operations | Deployment, rollback, SLOs, monitoring | Load/security tests and incident/rollback exercises pass |

### 19.1 Production checklist

- Replace demo authentication and in-memory persistence; implement tenant-scoped database constraints and migrations.
- Apply real permissions on every endpoint; add CSRF, secure sessions, resource checks, audit, idempotency, concurrency and rate controls.
- Split client and server exports and product-scoped registries. Validate all supported configurations before release.
- Adopt generated OpenAPI integration, compatibility checks, reviewed lockfile and dependency scanning.
- Add full localization, accessibility and visual regression coverage.
- Configure real CODEOWNERS, protected branches, required checks, deployments and rollback.
- Add health endpoints, tracing, redacted logs, SLOs, load tests and capacity plans.
- Review repository visibility. The current repository is public; do not add enterprise confidential information or production credentials.

Open decisions: identity provider, data isolation strategy, product entitlement model, traffic/SLOs, tenant configuration delivery, infrastructure, localization requirements, license and release governance. Record these as ADRs before production use. Do not convert unverified assumptions into commitments.

## 20. Implementation status and references

| Capability | Current starter |
| --- | --- |
| Next.js/Nx projects and public aliases | Implemented reference |
| Tenant and product selection, navigation, branding | Two tenants/two products; static catalogs |
| Shared screens and resolver | Three screen types; deterministic insert/remove/rename |
| Component registry | Implemented; centralized sample imports |
| Form, query, design system, localization | Examples implemented; localization limited to navigation |
| BFF and Spring Boot | Demo authorization, typed adapters and in-memory customer workflow |
| OpenAPI | Sample contract and optional generation command |
| Testing and CI configuration | Supplied; only documented dependency-free/static checks verified during generation |
| Proposed defineScreen/defineProduct/defineTenant facades | Design proposal, not implemented as public APIs |
| OIDC, persistent database isolation, generated-client integration | Required production extensions |
| Production observability, full design catalogue, visual regression | Required production extensions |

### Verification

At initial generation, five dependency-free Node tests passed, 45 TS/TSX source files were syntax-checked, static imports and config syntax were checked, and the generator was exercised. The full dependency-aware typecheck, Nx lint, Next.js build, Storybook, Spring Boot integration and browser tests were not run in that environment due to dependency/toolchain availability. See [VERIFICATION.md](../VERIFICATION.md). This document does not change or re-test application code, and makes no new claims about CI results.

### Repository references

- [README — setup and demo scenarios](../README.md)
- [Framework verification](../VERIFICATION.md)
- [Nx dependency constraints](../eslint.config.mjs)
- [CI workflow](../.github/workflows/ci.yml)
- [Screen composition resolver](../framework/configuration/src/composition.ts)
- [Application composition](../apps/portal/src/application-composition.tsx)
- [API contract](../contracts/openapi.yaml)

### Further reading

- [Next.js App Router documentation](https://nextjs.org/docs/app)
- [Next.js Backend for Frontend](https://nextjs.org/docs/app/guides/backend-for-frontend)
- [Nx enforce module boundaries](https://nx.dev/docs/features/enforce-module-boundaries)
- [Nx Next.js integration](https://nx.dev/docs/technologies/react/next/introduction)
- [MUI Next.js integration](https://mui.com/material-ui/integrations/nextjs/)
- [TanStack Query documentation](https://tanstack.com/query/latest)
- [React Hook Form](https://react-hook-form.com/)
- [OpenAPI specification](https://spec.openapis.org/oas/latest.html)
- [Spring Security reference](https://docs.spring.io/spring-security/reference/)
- [OWASP application security verification standard](https://owasp.org/www-project-application-security-verification-standard/)

## 21. Technology selection — alternatives, trade-offs and recommendations

**Selection criteria:** maintainability, functionality, architecture enforcement, Next.js compatibility, security, team productivity and operational cost. Bold selections are recommended for this project, not universal winners. Comparisons are qualitative; verify versions, licenses and performance in a pilot.

### 21.1 Frontend framework

| Technology | Routing / layouts | SSR / server runtime | BFF support | Decision |
| --- | --- | --- | --- | --- |
| **Next.js** | Built-in | Built-in | Route handlers | **Selected:** integrated React platform |
| Vite + React Router (SPA) | Router library | Separate setup | Separate server | Simpler if SPA is sufficient |
| React Router Framework | Built-in | Optional SSR | Loaders/actions | Strong alternative |
| TanStack Start | Typed routing | SSR | Server functions | Evaluate if typed routing dominates |
| Angular | Built-in | Optional SSR | Separate integration | Different UI ecosystem |
| Nuxt / SvelteKit | Built-in | Built-in | Server routes | Different UI ecosystem |
| Thymeleaf / JSF | Server-side | Server-side | Java integration | Java-centric forms |

### 21.2 Monorepo and build tools

| Technology | Task graph / cache | Dependency rules | Generators | Decision |
| --- | --- | --- | --- | --- |
| **Nx** | Built-in | Tag-based ESLint rules | Built-in | **Selected:** team boundaries |
| Turborepo | Built-in | Boundary tooling / extra policy | Scaffolding tools | Good task-first alternative |
| pnpm/npm/Yarn workspaces | Workspace scripts | Extra tooling | Manual | Minimal setup |
| Lerna | Nx-backed tasks | Configured rules | Package tooling | Publishing-focused |
| Bazel | Fine-grained | Explicit build graph | Custom rules | Higher setup cost |
| Separate repositories | Per repository | Repo/package boundary | Per repository | Independent releases |

### 21.3 Language, package manager and runtime

| Responsibility | Selected | Alternatives | Functional reason / trade-off |
| --- | --- | --- | --- |
| Language | **TypeScript strict** | JavaScript + JSDoc, Flow | Typed contracts and refactoring; runtime validation still needed |
| Components | **React functions/hooks** | Class components | Composition instead of inheritance |
| Package manager | **pnpm** | npm, Yarn, Bun | Workspaces + shared content-addressed storage; check hoisting compatibility |
| Runtime | **Node.js supported LTS** | Bun, Deno | Established Next.js compatibility; alternatives need integration tests |
| Static hosting | Conditional SPA | Next.js server | No Node production server if dynamic server features are unnecessary |

### 21.4 UI component libraries

| Technology | Ready-made controls | Theming | Advanced table/grid | Decision |
| --- | --- | --- | --- | --- |
| **MUI Core** | Broad | Central theme / tokens | MUI X add-on | **Selected:** shared enterprise UI |
| Ant Design | Broad | Theme tokens | Rich table | Strong admin UI alternative |
| shadcn/ui | Copied components | Source-level control | Compose separately | More ownership |
| Radix / Base UI / React Aria | Headless primitives | Build own styles | Separate library | Maximum design control |
| Chakra UI / Mantine | Broad | Theme system | Evaluate add-ons | Viable alternative |
| PrimeReact | Broad | Theme system | DataTable | Viable alternative |
| Bootstrap / custom | Basic / build own | CSS / custom | Separate or custom | More assembly for rich UI |

### 21.5 Styling and tenant theming

| Technology | Runtime tenant theme | Scoped styles | Decision |
| --- | --- | --- | --- |
| **MUI + Emotion** | Theme provider | CSS-in-JS | **Selected:** native MUI integration |
| CSS Modules + variables | CSS variables | Yes | Good for custom layouts |
| Tailwind | Token/variable mapping | Utility classes | Good for headless UI |
| SCSS | CSS variables needed | With modules | Preprocessor option |
| styled-components | Theme provider | CSS-in-JS | Duplicates Emotion role |
| vanilla-extract | CSS variable themes | Build-time CSS | Evaluate build integration |

### 21.6 Forms

| Technology | Field arrays / nested fields | Validation | State subscriptions | Decision |
| --- | --- | --- | --- | --- |
| **React Hook Form** | Yes | Resolver integration | Field-level | **Selected:** complex reusable forms |
| Formik | Yes | Schema / custom | Context / field APIs | Familiar alternative |
| TanStack Form | Yes | Schema / custom | Fine-grained | Strong typed alternative |
| React Final Form | Field-array add-on | Custom | Fine-grained | Evaluate maintenance |
| Native React forms | Manual | Native / manual | Manual | Best for simple forms |

### 21.7 Runtime validation

| Technology | TS type inference | Runtime parsing | Cross-field rules | Decision |
| --- | --- | --- | --- | --- |
| **Zod** | Yes | Yes | Refinements | **Selected:** typed forms + API validation |
| Valibot | Yes | Yes | Schema actions | Modular alternative |
| Yup | Yes | Yes | Tests / conditions | Form-oriented alternative |
| Ajv / JSON Schema | Schema typing / tooling | Yes | Schema rules / keywords | Best for interoperable JSON schemas |
| TypeBox / ArkType | Yes | With validator / built-in | Schema-dependent | Evaluate integration |
| TS only / manual guards | Static / manual | No / manual | Manual | Insufficient alone at API boundary |

### 21.8 Server state

| Technology | Cache / refetch | Mutation / invalidation | API model | Decision |
| --- | --- | --- | --- | --- |
| **TanStack Query** | Yes | Yes | REST or any promise | **Selected:** interactive server state |
| SWR | Yes | Yes | Any fetcher | Lean alternative |
| RTK Query | Yes | Yes | Endpoint definitions | Best with Redux Toolkit |
| Apollo / urql | Yes | Yes | GraphQL | Only for GraphQL architecture |
| Server Component fetch | Server cache policy | Not client mutation cache | HTTP | Use for initial server reads |
| useEffect + fetch | Manual | Manual | HTTP | Simple isolated calls only |

### 21.9 Client state

| Technology | Local/shared state | Selectors / transitions | Decision |
| --- | --- | --- | --- |
| **React state / Context** | Local / provider | Reducer / context | **Default:** no added dependency |
| **Scoped UI store (optional future capability)** | Shared scoped store | Selectors | Only if React state is insufficient |
| Redux Toolkit | Shared store | Selectors / actions | Complex shared event-driven state |
| Jotai | Atoms | Derived atoms | Fine-grained alternative |
| MobX | Observable state | Reactive tracking | Different programming model |
| XState | State machines | Explicit transitions | Complex workflow only |
| URL parameters | Shareable view state | Router | Filters/pagination; no sensitive data |

### 21.10 HTTP, API contract and integration

| Technology | Transport / contract | Generation | Decision |
| --- | --- | --- | --- |
| **Native fetch** | HTTP platform API | No | **Selected:** thin scoped adapters |
| Axios / ky / ofetch | HTTP wrappers | No | Convenience; additional dependency |
| **OpenAPI Generator** | REST specification | Client + DTO | Production target |
| openapi-typescript + openapi-fetch | Typed REST paths | Types | Lightweight alternative |
| Orval | REST spec | Client / query integrations | Evaluate generated conventions |
| Manual DTOs | Hand-written REST types | No | Demo only; drift risk |
| GraphQL + codegen | GraphQL schema | Yes | Only if backend adopts GraphQL |
| tRPC | TypeScript RPC | Inferred contracts | Poor fit for Java REST |

### 21.11 Browser-to-backend architecture

| Option | Browser token exposure | Server rendering | Extra hop | Decision |
| --- | --- | --- | --- | --- |
| **Next.js BFF** | Server-held tokens possible | Yes | Yes for browser requests | **Selected:** UI-specific API boundary |
| Direct browser → Spring | Depends on session design | Separate | No BFF hop | Good for secure same-origin SPA |
| API gateway | Depends on auth design | Separate | Gateway hop | Routing/policy, not UI orchestration |
| Dedicated BFF | Server-held tokens possible | Separate integration | Yes | Independent BFF deployment |
| Server Actions | Server-side integration | Yes | Server invocation | React-specific mutations |

### 21.12 Authentication and authorization (production)

| Option | SSO / standards | Hosting | Decision |
| --- | --- | --- | --- |
| **Existing enterprise IdP + OIDC + Spring Security** | OAuth2/OIDC | Existing IdP | **Preferred:** enterprise governance |
| Keycloak | OIDC/SAML | Self-hosted or managed | If IdP must be operated |
| Entra ID / Okta / Auth0 | OIDC and enterprise SSO | Managed | Evaluate corporate provider/cost |
| Auth.js / OIDC client | Provider integration | Application | Evaluate Next/session compatibility |
| Spring OAuth2 Client | OIDC integration | Java server | Alternative Spring-owned session |
| Custom credentials/JWT | Build own | Application | Avoid unnecessary security risk |

### 21.13 Testing tools

| Responsibility | Selected | Alternatives | Functional reason |
| --- | --- | --- | --- |
| Pure logic | **Node test** | Vitest, Jest | Dependency-free core tests |
| Unit tests | **Vitest** | Jest, Mocha | TS/ESM-friendly test tooling |
| Component tests | **React Testing Library** | Enzyme, real-browser tests | Observable DOM behavior |
| DOM environment | **jsdom** | Happy DOM, browser mode | Lightweight component tests; not real layout |
| API mocks | **MSW** | WireMock, Prism, fetch mocks | Network-boundary fixtures |
| E2E | **Playwright** | Cypress, Selenium, Puppeteer | Browser contexts, traces, multiple engines |
| Java integration | **Spring Boot Test / JUnit** | TestNG, external API tests | Real backend validation and security |
| Component catalogue | **Storybook** | Ladle, custom showcase | Isolated documentation and stories |
| Visual / accessibility | Playwright screenshots / axe | Chromatic, hosted tools | Conditional; manual accessibility also required |

### 21.14 Developer tooling and localization

| Responsibility | Selected | Alternatives | Functional reason |
| --- | --- | --- | --- |
| Lint | **ESLint + Nx** | Biome, Oxlint, dependency-cruiser | Next/TS rules + architecture checks |
| Formatting | **Prettier** | Biome formatter | Consistent formatting |
| Type checking | **tsc** | Transpile only | Checks public TS contracts |
| Localization | **next-intl** | i18next, FormatJS, Intl | Next server/client locale integration |
| Test/catalogue bundler | **Vite** | Webpack-based setups | Test/Storybook transform; not production Next runtime |
| Governance | **CODEOWNERS + CI** | Manual review | Explicit ownership and required checks |

### 21.15 Backend, persistence and operations

| Responsibility | Recommendation | Alternatives | Functional reason / condition |
| --- | --- | --- | --- |
| Backend | **Spring Boot MVC** | WebFlux, Quarkus, Micronaut, NestJS | Existing Java business services; workload decides concurrency |
| Java build | **Maven** | Gradle | Existing conventions |
| Database | Existing supported RDBMS | PostgreSQL, Oracle, MongoDB | Transactions/isolation needs decide |
| Tenant isolation | Choose by risk | Shared tables, separate schemas/databases | Isolation vs operational cost |
| Cache | None initially | Redis, local cache | Add for measured need; scope keys |
| CI | **GitHub Actions** | Jenkins, GitLab CI, Azure DevOps | Integrated repository pipeline |
| Packaging | Separate frontend/backend artifacts | OCI containers, VM, managed hosting | Infrastructure-dependent |
| Orchestration | Existing platform | Kubernetes, ECS, managed app services | Only if operations justify it |
| Observability | OpenTelemetry target | Vendor SDKs, Micrometer + exporter | Portable instrumentation; backend still needed |
| Monitoring | Approved corporate platform | Grafana/Prometheus/Tempo, Datadog, cloud services | Cost, retention, privacy |

### 21.16 Optional UI and workflow libraries

| Function | Start with | Alternatives | When to add |
| --- | --- | --- | --- |
| Data tables | MUI Table | MUI X, AG Grid, TanStack Table | Virtualization, advanced editing/filtering |
| Date picker | Native / MUI X | React DayPicker | Complex calendar UX |
| Date/time | Intl / platform APIs | date-fns, Day.js, Luxon | Date arithmetic or zone handling |
| Charts | None by default | MUI X Charts, Recharts, ECharts, Chart.js, D3 | Actual dashboard requirements |
| Icons | One icon set | MUI Icons, Lucide, SVG | Consistent visual language |
| Workflows | React composition | XState | Complex explicit transitions |

### 21.17 Architecture patterns

| Option | Shared UI | Tenant/product variation | Deployment | Decision |
| --- | --- | --- | --- | --- |
| **Hybrid modular monolith** | Yes | Typed extensions + React | One Next app | **Selected:** code isolation without runtime fragmentation |
| Feature-based / FSD | Yes | Add extension rules | Flexible | Useful organizational conventions |
| Atomic design | Yes | Not addressed | Flexible | Presentation only |
| Fully JSON-driven | Yes | Declarative | Flexible | Complex workflows become difficult |
| React composition only | Yes | Explicit components | Flexible | Best for unique screens |
| Micro-frontends | Via shared contracts | Per application | Independent | Only for real release/isolation needs |
| Multiple Next apps in Nx | Shared libraries | Per application | Independent | Possible intermediate step |

### 21.18 Final stack at a glance

| Priority | Technology |
| --- | --- |
| Foundation | Next.js, React, TypeScript, Nx, pnpm, Node LTS, MUI/Emotion, native fetch, Spring Boot/Maven |
| Standard capabilities | React Hook Form, Zod, TanStack Query, next-intl (if multilingual), ESLint/Prettier, Vitest/RTL, MSW, Playwright, Storybook |
| Optional | Scoped UI store, grids/charts, XState, Redis, Kubernetes, micro-frontends |
| Required before production | OIDC + Spring Security, persistent tenant isolation, OpenAPI integration, OpenTelemetry/monitoring, lockfile and security testing |

**Validation:** Compare shortlisted options on the same representative screens; measure build/bundle size, interaction latency, change effort, accessibility, tenant security, licensing and operational costs. No comparative benchmarks have been executed. Supporting packages (React DOM, type declarations, Nx plugins, Emotion adapters, RHF resolvers and test helpers) follow their parent technology choices; they are not separate architectural decisions. See Chapter 20 for official documentation. Review current compatibility and licensing, especially paid data-grid features.

## 22. Screen runtime — revised design and implementation

> This section supersedes original implementation details in Chapters 1–20 where they conflict. Chapters 1–20 document the original reference architecture and remain useful for background. The revised target is 50 common screens, multiple tenants/products and an external identity/access system. The demo implements two products and two tenants, not all 50 screens.

### 22.1 Shared-screen design

~~~mermaid
flowchart TD
    Route["Authorized Next.js route"] --> Host["Lazy product host"]
    Host --> Resolve["Typed slot resolver"]
    Resolve --> Variant["Immutable product + tenant definition"]
    Definition["Shared initialScreenDefinition"] --> Runtime["ScreenRuntime"]
    Variant --> Runtime
    Context["Verified workspace + mounted-screen context"] --> Runtime
    Runtime --> Screen["ApplicationScreen / screen-scoped form"]
    Screen --> Contractor["Contractor"]
    Screen --> Insured["Insured person"]
    Screen --> Agent["Agent"]
    Screen --> Product["Product information + optional tenant fields"]
    Screen --> Payment["Payment"]
~~~

| Variation | Mechanism |
| --- | --- |
| Shared contractor, insured, agent, payment | Direct React composition |
| Product coverage | Product-specific lazy host and typed slot |
| Tenant B employer requirement | Combined tenant/product variant; reuses coverage component |
| Variant UI/validation/action labels | One frozen variant definition |
| Branding | Existing theme provider |
| Structural screen changes | Legacy resolver remains available, not required for the normal screen |
| Completely different workflow | Dedicated React screen, only where necessary |

Scope resolution is combined tenant/product, product, tenant-only, default. For product contracts, register a combined override when a tenant needs a different implementation; a generic tenant fallback must not accidentally replace a product's required behavior. Duplicate registrations and missing required slots throw. The product host additionally rejects a product scope mismatch.

The initial screen uses a flat API contract for the demo: existing contractor name/email/address, new required insuredPersonName and agentCode, coverage, optional employer and payment. OpenAPI and Java validation match the new fields. Existing callers must provide the two new fields. The backend still persists only the sample customer in memory; a durable application draft and agent verification require production work.

### 22.2 Resource lifecycle

| Resource | Lifetime |
| --- | --- |
| Shared screen definition, slot registry and compiled variant schema | Module instance; immutable by convention and frozen at the outer boundary |
| Browser API client and stateless server services | Module instance; no retained request-specific state |
| QueryClient and UI store | Mounted authorized workspace |
| Screen execution context | Mounted screen; useId identifies the instance |
| React Hook Form data and mutation state | Mounted screen/form |
| HTTP request context | Independent invocation; immutable permission snapshot |
| AsyncLocalStorage | Request correlation only, not authoritative identity |

Workspace keys include tenant, product, user, locale and the returned permission set. Providers remount on changes to that key; obsolete reads are cancelled on unmount. Server authorization remains mandatory for every protected operation; the scope key cannot revoke access by itself. Production session revisions and active-session revocation must be integrated with the external system. No browser localStorage, object pooling or singleton mutable screen state is used. Dynamic imports are defined per product; production bundle analysis must confirm actual chunk behavior.

### 22.3 Common request pipeline

~~~mermaid
flowchart TD
    A["Business API route"] --> B["defineApi: unique request ID and async trace"]
    B --> C["Origin check for write"]
    C --> D["Trusted identity/access adapter"]
    D --> E["Verify requested scope and permission"]
    E --> F["Independent immutable request context"]
    F --> G["Endpoint-specific bounded parsing / Zod"]
    G --> H["Stateless service.executionDomain(context, input)"]
    H --> I["Spring Boot adapter with correlation ID"]
    I --> J["Response / safe errors / no-store headers"]
~~~

The protected customers and applications endpoints share the executor. Session login/logout endpoints have a different lifecycle and remain separate. Each endpoint declares permission, parser, execution function and success status. The application write requires same-origin validation and bounded UTF-8 JSON (64 KiB default). The existing demo access adapter resolves session identity and obtains verified context from Spring Boot before service execution. Spring Boot independently enforces business access. Replace demo adapters with the organization's actual identity/access integration; no production authentication is claimed.

### 22.4 Main source files

| Layer | File |
| --- | --- |
| Generic immutable screen and injected context | [ScreenRuntime.tsx](../libs/platform/screen-engine/src/ScreenRuntime.tsx) |
| Typed composition resolver | [composition.ts](../framework/configuration/src/composition.ts) |
| Shared initial screen and controller | [application domain](../libs/domains/application/src/index.tsx) |
| Shared insured and agent sections | [PartySections.tsx](../libs/domains/customer/src/PartySections.tsx) |
| Lazy selection | [application-composition.tsx](../apps/portal/src/application-composition.tsx) |
| Variant factory | [variants/shared.tsx](../apps/portal/src/variants/shared.tsx) |
| Product definitions | [Life](../apps/portal/src/variants/life.tsx), [Health](../apps/portal/src/variants/health.tsx) |
| Workspace runtime factory | [runtime.ts](../libs/platform/shell/src/runtime.ts) |
| Client HTTP adapter | [data access](../libs/data-access/src/index.ts) |
| Generic HTTP pipeline and service contract | [request-pipeline.ts](../apps/portal/src/request-pipeline.ts) |
| External-access adapter boundary | [bff.ts](../apps/portal/src/bff.ts) |
| Constructor-injected singleton services | [services.ts](../apps/portal/src/services.ts) |
| API contract | [openapi.yaml](../contracts/openapi.yaml) |
| Verification | [VERIFICATION.md](../VERIFICATION.md) |

### 22.5 What to adopt next

| Priority | Work |
| --- | --- |
| P0 | Run dependency installation, full typecheck/lint, production build, Java tests and Playwright CI |
| P0 | Integrate actual enterprise identity/access system and persistent application storage |
| P1 | Pilot second complex screen and reuse party components with narrower domain contracts |
| P1 | Split server framework into its own tagged Nx library when a second application consumes it |
| P1 | Generated OpenAPI client integration, production request tracing/metrics and idempotency |
| P2 | Profile render, bundle, network and memory; evaluate React Compiler with compatibility tests |
| P2 | Expand catalogue to 50 screens only as business requirements become available |

The runtime update does not upgrade dependency versions. Use a currently supported Node LTS, review current security patches and validate compatibility before upgrading. No performance benchmarks or production readiness claims are made.

## 23. Hierarchical tenancy and performance

> This section supersedes the earlier runtime design where the implementation differs. See the [detailed hierarchy design and benchmark plan](hierarchical-performance.md).

The demo now has four parent tenants and 32 children of Delta, with two products and existing shared screens. Actual enterprise tenant identities and policies remain to be supplied. Existing URL and API patterns accept the effective tenant identifier, for example /delta-12/life/application. The canonical deployment-versioned TypeScript catalogue is loaded by Next.js; generated effective properties are packaged by Spring Boot. Policy resolution inherits root-to-leaf common and product-specific settings, and authoritative access and data isolation remain at the effective tenant scope. The product host selects hierarchical component slots and caches equivalent immutable functional variants.

| Area | Hierarchy change |
| --- | --- |
| Configuration | Versioned policy resolution, bounded cache, parent/sub-tenant overrides |
| Component variation | Child/product, ancestor/product and product fallback; demo Delta 20 Health replacement |
| State isolation | Exact effective tenant, product, identity, permission set and catalogue version |
| Backend | Shared policy catalogue, authorized count endpoint, optional virtual threads |
| Throughput | Per-process global, parent and effective-tenant admission control |
| Latency | Upstream timeout, disabled speculative workspace prefetch, count-only dashboard |
| Overload | 429/503 with Retry-After, no automatic query retry |
| Measurement | Server-Timing, request ID, k6 mixed-tenant read workload |

Default concurrency limits are 128 global, 64 per parent, 32 per effective tenant, and upstream timeout is 5 seconds. These are illustrative per-process settings, not measured capacity or global quotas. Virtual threads are disabled by default and can be tested using ENABLE_VIRTUAL_THREADS=true. External identity integration, real database, deployment-wide resource control, version coordination and performance validation remain necessary.

Local verification: 16 dependency-free tests passed, including 72 scope resolutions and prior concurrent request isolation; 56 TypeScript source files parsed without syntax errors. Strict type checking passed for the dependency-free hierarchy, slot and admission modules. Full builds, Java/browser integration and k6 benchmark remain unexecuted in the generation environment. See [VERIFICATION.md](../VERIFICATION.md).


---

**Guiding principle:** Abstract infrastructure aggressively, abstract business functionality carefully, and keep ordinary React composition available. The framework is successful when it makes the correct implementation the easiest implementation without becoming a second programming language.

## Current typed configuration architecture

[ADR-006](decisions/ADR-006.md) and the [typed configuration design flow](typed-configuration.md) supersede earlier central-JSON and browser resolution descriptions. Developers author TypeScript, server imports typed configuration directly and builds in-memory indexes; compiler validates and emits only minimal identity TypeScript and Java properties; authorized routes pass effective snapshots to client screens. Existing business and API behavior is retained.


## Component-driven workflow refinement
See [ADR-010](decisions/ADR-010.md) and [screen composition](screen-composition.md). The shared application workflow derives its common plan from product metadata, accepts paired product design input/review and common-panel extensions, and uses a common coverage field unless replaced. Product eligibility is an exact optional allowlist compiled to authoritative backend scope support. Existing generic safety mechanisms and scope inheritance remain; no change to persistence, wire data shape or approved product rules.
