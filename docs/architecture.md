# Enterprise Multi-Tenant UI Framework
## Architecture, technical design and developer handbook

| Document property | Value |
| --- | --- |
| Status | Proposed production architecture; reference starter implemented |
| Revision | 1.1 |
| Scope | Next.js frontend platform and Spring Boot integration |
| Target scale | 100 business screens, 10 products, multiple tenants and multiple development teams |
| Deployment decision | Modular monolith first; independently deployable applications when justified |
| Reference implementation | Two tenants, two products, three screen types |
| Audience | Architects, platform engineers, product developers, backend engineers, QA and technical leads |

> **Read this first:** This document consolidates the architecture, framework abstraction, sample implementation and development standards. "Current" describes the reference starter. "Target" describes the recommended production design. Proposed APIs and infrastructure are not claims of existing implementation. The starter is not production-ready.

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
| UI state | React state / scoped Zustand | Transient cross-component interaction |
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

[Screen engine source](../libs/platform/screen-engine/src/config.ts):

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

The actual source is [config.ts](../libs/platform/screen-engine/src/config.ts). This algorithm contains no insurance-specific conditions or tenant identifiers. Mandatory IDs are provided by the composition root. Keep backend authorization independent of this resolver.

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

See [SectionRenderer.tsx](../libs/platform/screen-engine/src/SectionRenderer.tsx). A product registry is assembled at the application root. At ten products, split the registries by product, use route-level loading and avoid eager imports of every product.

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
| Generic engine | [resolver](../libs/platform/screen-engine/src/config.ts), [renderer](../libs/platform/screen-engine/src/SectionRenderer.tsx) |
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
| Shared transient UI state | Scoped Zustand store |
| Session credentials | Server only |
| Durable business records | Spring Boot / database |

No global business-data store. Do not mirror Query state in Zustand. Keep provider and query-client lifetimes scoped to tenant/product/user, as the current shell does.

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

Do not wrap every hook, use one enormous form model, put all business data in Zustand, create a global registry containing every product, force unique screens through the resolver, or turn the BFF into a second business backend. Keep the platform small; evolve abstractions from demonstrated repeated needs.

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
- [Screen resolver](../libs/platform/screen-engine/src/config.ts)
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

### 21.1 Evaluation method

The question is not which library is universally best. It is which combination minimizes long-term delivery risk for **100 screens, 10 products, multiple tenants, many developers and an existing Spring Boot backend**. The evaluation considers architecture enforcement, maintainability and onboarding, tenant-aware security, React/Next.js integration, functionality, testability, performance, operational complexity, ecosystem support, licensing and switching cost.

The comparisons below are qualitative architectural judgments, not benchmark results. They cover the leading practical alternatives and the option of using no additional library where appropriate; they are not an exhaustive inventory of every package. Choices marked **conditional** should be adopted only when a real requirement justifies them. Existing starter versions are recorded in the manifests; this chapter does not upgrade dependencies or claim that the versions are the latest. Check support, vulnerabilities, compatibility and licenses before production adoption.

| Priority | Selection rule |
| --- | --- |
| Mandatory gate | Security, maintained compatible version, acceptable license, reproducible builds |
| Highest design priority | Readable code, explicit ownership, dependency boundaries and low change impact |
| High priority | Enterprise functionality, tenant customization, testing and developer experience |
| Medium priority | Measured performance, operational overhead and implementation effort |
| Tie-breaker | Existing team expertise, migration effort and smaller dependency surface |

### 21.2 Frontend framework: Next.js App Router

| Alternative | Strength | Cost or constraint | Best fit |
| --- | --- | --- | --- |
| **Next.js App Router** | React Server Components, nested layouts, routing, server rendering and route handlers in one framework | Node runtime for dynamic features; server/client boundary and caching complexity | Our platform when server-side session integration and rendering are useful |
| React + Vite + React Router | Simple static deployment, fast local iteration, flexible client architecture | Must design API/session integration separately; no built-in server runtime in a plain SPA | Authenticated internal portal where Spring Boot already safely handles browser sessions or a separate BFF |
| React Router Framework Mode | Loaders/actions, nested routing, optional SSR and SPA mode | Different data-loading conventions; migration/training cost from current starter | Route-centric React teams that prefer explicit loader/action conventions |
| TanStack Start | Typed routing, full-stack React and TanStack ecosystem | Validate deployment adapter, lifecycle support and ecosystem fit | Teams prioritizing typed route/search contracts |
| Angular | Integrated DI, routing, forms and strong conventions | Different component model and skill requirements; would abandon the requested Next.js/React stack | Organizations already standardized on Angular |
| Vue/Nuxt | Integrated Vue rendering/routing and conventions | Different ecosystem and retraining cost | Vue-standard organizations |
| SvelteKit | Compact component model and full-stack capabilities | Different ecosystem, UI library choices and hiring assumptions | Teams committed to Svelte |
| Spring MVC + Thymeleaf / Jakarta Faces | Server-centric Java integration; fewer frontend runtimes | Rich client interaction and independent frontend modularity require different approaches | Simpler server-rendered business forms or existing Java UI systems |

**Decision:** Retain Next.js App Router. It supports the requested stack and lets the platform combine server-side context/session handling with interactive React features. Use Server Components for suitable initial reads and Client Components for interaction. Do not choose it merely for SEO: this is primarily an authenticated enterprise application.

**When to reconsider:** A plain Vite SPA plus an existing secure Spring-hosted BFF may be a simpler architecture if SSR, React Server Components and Next.js server features provide little measurable value. Do not run Node just because the application uses React. See [Next.js App Router](https://nextjs.org/docs/app), [Next.js BFF guide](https://nextjs.org/docs/app/guides/backend-for-frontend) and [React Router modes](https://reactrouter.com/start/modes).

### 21.3 React and TypeScript

| Alternative | Strength | Limitation |
| --- | --- | --- |
| **React functional components and hooks** | Natural composition, context and a large compatible library ecosystem | Developers must follow agreed conventions; React does not enforce module ownership |
| Class-based React | Supported legacy component model | Inheritance is a poor fit for composing tenant/product variations; less aligned with modern React conventions |
| Vue/Svelte/Angular | Strong alternative UI models | Not interchangeable libraries inside the chosen Next.js architecture |
| **TypeScript strict mode** | Explicit public contracts, refactoring checks and editor support | Types are erased at runtime; requires careful model design |
| JavaScript + JSDoc | Incremental typing and simpler tooling in small codebases | Easier for inconsistent contracts to spread in a large multi-team project |
| Flow | Static checking of JavaScript | Smaller fit with the selected tools and generated API types |

**Decision:** React functional composition and strict TypeScript are baseline requirements. Avoid unrestricted any, unsafe assertions and unnecessary type-level programming. Validate external data at runtime; TypeScript alone cannot validate API responses. Use discriminated unions for screen operations rather than inheritance hierarchies.

### 21.4 Workspace orchestration: Nx versus alternatives

| Alternative | Project/task graph and caching | Architectural boundaries | Trade-off |
| --- | --- | --- | --- |
| **Nx** | Project graph, affected tasks, local/optional remote caching | Tag-based ESLint module boundary checks and custom generators | Requires project tagging and maintained rules |
| Turborepo | Task graph, caching and package-oriented pipelines | Boundary tooling exists; assess current maturity and required external lint rules | Attractive simpler task runner for package-oriented repositories |
| pnpm/npm/Yarn workspaces alone | Package linking and workspace scripts | No equivalent organizational architecture policy by default | Minimal tooling; teams must assemble graph, lint and affected-build conventions |
| Lerna | Workspace package operations and publishing workflows; modern task execution uses Nx | Depends on underlying workspace and configured enforcement | Useful for independently published packages; not necessary merely to split folders |
| Bazel | Fine-grained dependency/build control and reproducibility potential | Explicit build graph | Significant integration investment for a Next.js-first team |
| Separate Git repositories | Strong repository-level ownership and independent releases | Package versions and APIs form boundaries | Cross-repo coordination, publishing and integration overhead |

**Decision:** Nx with pnpm. Scope and type tags are especially valuable when ten product teams share customer/payment features without importing each other's internals. Turborepo is a serious alternative if task orchestration is the primary problem and boundary enforcement is handled separately. Do not select Nx Cloud automatically; local task caching and CI are enough to start. Evaluate remote-cache cost, trust and data access before enabling it. Never cache outputs containing credentials or tenant data. See [Nx module boundaries](https://nx.dev/docs/features/enforce-module-boundaries).

### 21.5 Package manager and runtime

| Alternative | Advantages | Trade-offs |
| --- | --- | --- |
| **pnpm** | Workspace support, content-addressed package storage, stricter dependency layout by default | Some tools require compatible hoisting settings; enforce a consistent version |
| npm | Bundled with Node, familiar lockfile and workspaces | Different dependency layout and workspace workflows; perfectly viable for simpler setups |
| Yarn | Mature workspace support; Plug'n'Play can catch dependency mistakes | PnP compatibility must be checked across Next/Nx/testing tools |
| Bun package manager | Fast-oriented tooling and workspace support | Validate lifecycle scripts, lockfile and CI compatibility before switching |
| **Node.js supported LTS** | Established Next.js runtime ecosystem and deployment support | Server processes need resource limits, monitoring and patching |
| Bun / Deno as runtime | Alternative runtime capabilities | Do not assume drop-in compatibility for every Next.js, native module or observability integration |
| Static browser deployment | No application Node server in production | Cannot use Next.js dynamic server features in static export; requires backend/gateway to own session integration |

**Decision:** pnpm and a supported Node LTS release that matches the framework/toolchain. Keep versions pinned in CI. Use a reviewed committed lockfile and frozen installs. The starter specifies Node >=22.16 and pnpm 10; these are historical baseline constraints, not an instruction to stay on unsupported versions.

### 21.6 UI component library: MUI versus alternatives

| Alternative | Ready-made enterprise components | Theming / customization | Maintenance and cost considerations |
| --- | --- | --- | --- |
| **Material UI (MUI Core)** | Broad controls, dialogs, form fields, tables | Central theme, variants, style overrides and tokens | Material defaults need customization; MUI X advanced features may require paid licensing |
| Ant Design | Especially strong admin-oriented forms, tables and complex controls | Theme tokens and component APIs | Different visual conventions; assess bundle/SSR integration and team familiarity |
| shadcn/ui + headless primitives | Common components copied into the project | High source-level control; commonly Tailwind-based | Our team owns copied source, upgrades and advanced enterprise patterns |
| Radix / Base UI / React Aria | Accessible interaction primitives | High design freedom; no prescribed complete visual system | More platform investment for cohesive forms, tables and templates |
| Chakra UI | Composable controls and theme system | Strong customization | Evaluate required complex table/grid features and Next.js integration |
| Mantine | Broad React component set and hooks | Flexible theme | Assess specific enterprise widgets and long-term team familiarity |
| PrimeReact | Broad enterprise component catalogue | Styled and customization options vary by version | Check component APIs, themes and required premium offerings |
| Bootstrap / React Bootstrap | Familiar standard layout and controls | CSS/theming conventions | Less aligned with the desired richer enterprise component platform |
| Custom components from scratch | Maximum control | Unlimited | Highest ownership burden for accessibility, interaction, testing and maintenance |

**Decision:** MUI Core is the best default for the proposed form-heavy, multi-tenant portal. Create organization-owned semantic tokens and a selective design-system API. Use its official Next.js integration and verify SSR/style hydration. Ant Design is the strongest practical challenger for dense admin workflows. If design freedom and source ownership dominate, pilot shadcn/ui or headless primitives instead. Do not mix multiple full UI suites casually: duplicated tokens, interaction behavior and styling increase maintenance.

**Licensing:** MUI X Community and commercial Pro/Premium tiers are distinct. Do not assume that a feature in a demo is available in the community tier; review the exact grid, picker and chart requirements, developer licensing and procurement terms. See [MUI Next.js integration](https://mui.com/material-ui/integrations/nextjs/) and [MUI X overview](https://mui.com/x/introduction/).

### 21.7 Styling and tenant design tokens

| Alternative | Strength | Cost |
| --- | --- | --- |
| **MUI theme + Emotion + Next integration** | Fits chosen component library; shared variants and dynamic tenant branding | Runtime styling and SSR cache integration require testing |
| CSS Modules + CSS custom properties | Native scoped styles, easy runtime tenant tokens, low runtime overhead | Need conventions for component variants and global tokens |
| Tailwind CSS | Consistent utility conventions, generated stylesheet, strong custom UI workflow | Long class lists without component abstractions; tenant token mapping must be designed |
| Sass/SCSS | Familiar preprocessor and reusable style organization | Compile-time variables alone do not solve runtime branding |
| styled-components | Component-oriented CSS-in-JS and theming | Additional runtime/integration considerations; duplicating Emotion is undesirable |
| vanilla-extract / build-time CSS-in-TS | Typed, build-time styling and tokens | Requires compatible build setup and a different authoring model |

**Decision:** Use MUI theme, Emotion (the selected MUI styling engine) and semantic CSS variables where useful. CSS Modules are a reasonable escape hatch for layout and non-MUI features. Avoid introducing Tailwind just to style components already covered by the MUI design system. If adopting a headless UI system later, Tailwind or CSS Modules may be the better primary choice. Measure styling overhead on representative screens rather than assuming one strategy is always fastest.

### 21.8 Tables, data grids, dates, charts and icons (conditional)

| Need | Recommended default | Alternatives and switch criteria |
| --- | --- | --- |
| Simple results table | MUI Table | Native HTML table for simpler semantics; no heavy grid dependency |
| Complex grid | Evaluate MUI X Data Grid Community first | AG Grid for extensive enterprise grid workflows; TanStack Table for headless control; Ant Design Table if standardizing on Ant Design. Evaluate paid features, virtualization, accessibility and server-side data |
| Date/time picker | Evaluate MUI X community picker | Native inputs for simple cases; React DayPicker for custom UI; check locale/time-zone requirements and adapter support |
| Date utility | Native Intl and platform APIs for formatting; choose date-fns, Day.js or Luxon if date operations justify it | date-fns modular functions; Day.js compact API with plugins; Luxon explicit date/time-zone model. Handle dates versus instants carefully |
| Charts | Add a chart library only for confirmed dashboard needs; evaluate MUI X Charts or Recharts | Apache ECharts for rich visualization; Chart.js for canvas charts; D3 when custom visualization requires lower-level control |
| Icons | One icon system aligned with design tokens | MUI Icons, Lucide, Heroicons or SVG assets; avoid several full icon libraries and enforce accessible labels |

These are evaluation candidates, not dependencies added to the starter. For tables at scale use server-side filtering and pagination. Test real row counts, virtualized keyboard navigation, editing and export features. Choose commercial grid capabilities only when business value justifies licensing.

### 21.9 Forms

| Alternative | Strength | Limitation |
| --- | --- | --- |
| Native forms / useState / React form actions | Minimal dependency, straightforward simple forms | Repeated field registration, errors, dynamic arrays and cross-field validation become costly |
| **React Hook Form** | Field registration, subscriptions, validation integration, nested forms and field arrays | Controlled UI components need suitable Controller/ref integration; complex schema design still required |
| Formik | Familiar form state and validation model | Compare render behavior and maintenance suitability in large dynamic forms |
| TanStack Form | Typed field APIs, flexible subscriptions and schema integrations | Different conventions; assess maturity and team familiarity against current RHF implementation |
| React Final Form | Subscription-based form state | Assess maintenance and ecosystem fit for current React/toolchain |

**Decision:** RHF with its resolver package is a good baseline for repeated complex forms. Reuse field sections within a FormProvider. Do not create one global form spanning unrelated products. Native forms remain suitable for a login/search button or small action. Pilot TanStack Form if typed field composition is demonstrably easier for complex wizards. See [RHF useForm](https://react-hook-form.com/docs/useform), [RHF integrations](https://react-hook-form.com/integrations) and [TanStack Form validation](https://tanstack.com/form/latest/docs/framework/react/guides/validation).

### 21.10 Runtime schema validation

| Alternative | Strength | Limitation |
| --- | --- | --- |
| **Zod** | Type inference, parsing, reusable schemas, refinement and RHF integration | Bundle/parse costs depend on schema size; avoid shipping huge server schemas |
| Valibot | Modular functional schema APIs and bundle optimization focus | Different authoring style; compare schema and resolver ergonomics |
| Yup | Familiar form-validation ecosystem | Different inference and coercion conventions |
| Ajv + JSON Schema | Strong fit for externally exchanged schema contracts and compiled validators | More work to model TypeScript-centric form rules; schema versions need governance |
| TypeBox / ArkType | Alternative typed runtime validation approaches | Validate team familiarity, interop and required transforms |
| Manual guards / TypeScript only | No extra library for very small checks | TypeScript does not enforce runtime input validity; hand-written schemas duplicate effort |

**Decision:** Zod for UI form and API boundary validation. Use explicit parse/safeParse and distinct input/output types when transformations require them. For remote declarative configuration, JSON Schema/Ajv can be a better fit if interoperable versioned schemas are required. Authoritative rules remain in Spring Boot; schema duplication should be minimized through contract generation where possible.

### 21.11 Server-state management

| Alternative | Strength | Limitation |
| --- | --- | --- |
| Native fetch in Server Components | Simple server-only initial reads; no client cache needed | Not a substitute for interactive client query/mutation lifecycle |
| **TanStack Query** | Query keys, stale/refetch policy, mutations, invalidation and pagination | Requires explicit scoping, cache policy and provider lifetime |
| SWR | Compact stale-while-revalidate model and flexible fetching | Compare mutation-heavy, pagination and invalidation workflows before choosing |
| RTK Query | Endpoint definitions and cache management integrated into Redux Toolkit | Adds/assumes Redux infrastructure |
| Apollo Client / urql | GraphQL-centric client and caching capabilities | Unnecessary GraphQL-specific architecture for existing REST contracts |
| useEffect + fetch | No dependency for isolated fetches | Repeated race handling, retries, cache, loading/error and invalidation logic |
| React Router loader/action data | Route-integrated fetch and submission | Useful in React Router architecture; not a drop-in replacement for Next App Router |

**Decision:** Use TanStack Query for interactive REST server state, and direct server-only fetch for appropriate Server Component reads. Do not globally duplicate API results in Zustand or Redux. RTK Query is a better fit if the organization already uses Redux Toolkit extensively. Keep query keys tenant/product/user aware, clear scoped caches on logout, and do not retry writes blindly. See [TanStack Query comparison](https://tanstack.com/query/latest/docs/framework/react/comparison) and [RTK Query overview](https://redux.js.org/toolkit/rtk-query/overview). Library comparison pages are vendor-authored; verify contested capabilities against alternatives' own docs.

### 21.12 Client state and workflow

| Alternative | Strength | Limitation |
| --- | --- | --- |
| **React useState/useReducer** | Local, explicit ownership; no additional dependency | Prop drilling or coordination for widely shared state |
| **React Context** | Dependency injection-like access for relatively stable scoped values | Frequently changing large context values can cause broad rerenders |
| **Zustand** | Small stores, selectors, simple shared UI state | Unrestricted global stores can become hard to reason about; SSR and tenant scoping need care |
| Redux Toolkit | Structured reducers/actions, devtools and middleware; useful for organization-wide event-driven state | More conventions and overhead for simple transient UI |
| Jotai / Recoil-like atom model | Fine-grained composable state | Evaluate maintenance, ecosystem and discoverability for many teams |
| MobX | Reactive observable object models | Implicit reactive dependencies may be harder to standardize in this platform |
| XState / explicit state machines | Explicit states/transitions for complex business workflows | Added modeling complexity; excessive for simple dialogs or fields |
| URL search parameters | Shareable, navigable state for filters and pages | Do not place sensitive data or large application state in URLs |

**Decision:** Local state first; Context for browser-safe tenant/product identity; URL state for filters; Zustand only for genuine cross-component transient UI state. Use a scoped store per workspace rather than a module-global singleton. If approval flows or wizards have complex transition rules, consider a state machine inside the owning feature; do not replace backend workflow authority. Redux Toolkit is preferable when the team specifically needs a disciplined shared action/reducer architecture. Zustand is optional, not a prerequisite for Next.js.

### 21.13 HTTP transport and API contract

| Alternative | Strength | Trade-off |
| --- | --- | --- |
| **Native fetch + thin typed adapters** | Platform API, fits Next.js server fetch controls; no extra HTTP client dependency | Must normalize errors, timeouts, cancellation and response validation |
| Axios | Interceptors and common HTTP client conventions | Additional abstraction; check Next server caching/runtime semantics |
| ky / ofetch | Convenience APIs around fetch | Extra dependency; establish one consistent error/retry policy |
| Hand-authored DTOs | Quick for a small demo | Contract drift and duplicated maintenance across Java/TS |
| **OpenAPI Generator typescript-fetch (target)** | Repeatable client/DTO generation from REST contract | Generated code size and customization; pin generator and review regeneration |
| openapi-typescript + openapi-fetch | Typed paths and relatively thin fetch client | Requires agreed API contract and custom integration conventions |
| Orval | Can generate client code and query integrations | More generated behavior; keep query keys and tenant scoping under platform control |
| GraphQL + codegen | Flexible selection of fields and schema-driven clients | Requires a GraphQL backend or gateway, unnecessary merely for frontend reuse |
| tRPC | End-to-end typing in a TS-first ecosystem | Does not naturally replace a Java Spring Boot REST contract |

**Decision:** Native fetch with explicit browser/server adapters now; generate REST types/clients from OpenAPI as production work. Evaluate openapi-typescript/openapi-fetch if generator output is unnecessarily heavy. Do not add Axios solely for familiarity. Keep domain-level wrappers responsible for endpoint behavior, decoders and query keys. For Java, consider springdoc-openapi or a contract-first specification with CI drift checks. Ensure error schemas, compatibility and optional/null semantics are reviewed. See [OpenAPI Generator](https://openapi-generator.tech/docs/generators/typescript-fetch/) and [OpenAPI specification](https://spec.openapis.org/oas/latest.html).

### 21.14 Browser-to-backend architecture

| Option | Benefits | Risks/cost |
| --- | --- | --- |
| Direct browser → Spring Boot | Fewer network hops, simple SPA hosting | Must design safe browser authentication, CORS or same-origin routing, API exposure and CSRF |
| **Browser → Next.js BFF → Spring Boot** | Server-held tokens, same-origin UI APIs, frontend-specific aggregation, direct initial server reads | Extra hop and runtime; requires careful session, timeout and tracing implementation |
| Browser → gateway → Spring Boot | Central routing, policy/rate-limit enforcement, useful across applications | Gateway alone does not provide all frontend session or view-model orchestration |
| Dedicated Java/Node BFF service | Independent BFF ownership and scaling; reusable across frontend deployments | Extra deployment and network/integration complexity |
| Next.js Server Actions | Convenient React-integrated mutations | Framework-specific contract; still requires independent auth and validation |
| Next.js as full business backend | One TS stack for new features | Duplicates existing Spring Boot business logic and risks inconsistent rules |

**Decision:** Thin Next.js route-handler BFF for this starter, direct server-only calls for initial reads. A BFF is not automatically faster or more secure: it is justified when it reduces browser credential exposure and centralizes UI-specific adaptation. Existing Spring Boot authority remains unchanged. If a same-origin gateway plus Spring session architecture meets all requirements more simply, reassess the Next.js BFF. Document latency and operational impact in the pilot.

### 21.15 Identity, authentication and authorization (production requirement)

| Alternative | Strength | Trade-off |
| --- | --- | --- |
| **Existing enterprise OIDC IdP + BFF session + Spring Security** | SSO, centralized identity governance, backend resource authorization | Identity integration, session lifecycle, tenant entitlements and token validation must be designed |
| Keycloak | Self-hosted OIDC/SAML and realm management | Operate, patch, monitor and recover the identity service |
| Microsoft Entra ID / Okta / Auth0 | Managed identity and enterprise integrations | Procurement, pricing, residency and policy constraints |
| Auth.js / suitable OIDC client library | Next-compatible identity/session integration candidates | Confirm provider, session storage, token refresh, version support and security fit |
| Spring Security OAuth2 Client + Spring-owned session | Java-centric session/BFF; useful when frontend is a static SPA | Different placement of session responsibility |
| Custom username/password and JWT implementation | Maximum control | High security and compliance risk, unnecessary unless specialized requirements justify it |
| Browser-held OAuth access tokens | Can work with appropriate SPA OAuth flow | More exposed to browser XSS than server-held credentials; evaluate threat model |

**Decision:** Prefer the organization's existing identity provider and standards-based OAuth2/OIDC integration. Use authorization code flow with PKCE, server-side token/session handling and Spring Security Resource Server for backend bearer tokens as appropriate. The precise OIDC client/session library is intentionally not selected until enterprise identity requirements are known. For authorization, use simple role/permission checks plus resource and tenant membership enforcement; consider policy engines such as OPA/Cedar or relationship authorization only when complexity warrants them. UI permissions never substitute for API authorization. See [Spring Security OAuth2](https://docs.spring.io/spring-security/reference/servlet/oauth2/) and [JWT resource server](https://docs.spring.io/spring-security/reference/servlet/oauth2/resource-server/jwt.html). The demo secret and identity selector must be removed before production.

### 21.16 Localization

| Alternative | Strength | Limitation |
| --- | --- | --- |
| **next-intl** | Next.js-oriented messages and locale formatting across appropriate server/client usage | Next-specific integration conventions |
| i18next / react-i18next | Broad ecosystem, language loading and cross-framework options | More explicit Next.js integration/configuration |
| FormatJS / react-intl | ICU message and international formatting ecosystem | Additional catalogue/extraction conventions |
| Native Intl + hand-written dictionaries | Minimal dependencies for very limited localization | Plurals, extraction, translation workflows and consistency require discipline |

**Decision:** next-intl fits the Next.js portal; retain it if full localization is required. Use native Intl formatting where appropriate. If the company already standardizes on i18next or FormatJS across many applications, interoperability may outweigh Next-specific convenience. Do not translate IDs or store locale-sensitive formatted values as authoritative business data. Ensure Japanese/English layouts and regional date/currency rules are tested.

### 21.17 Unit and component testing

| Alternative | Strength | Limitation |
| --- | --- | --- |
| **Node built-in test runner** | No npm test-runner dependency for pure logic | Not a complete React DOM testing environment |
| **Vitest + Vite + React plugin** | TypeScript/ESM-oriented test tooling and Jest-like APIs | Test transform is not Next.js production build; verify framework-specific behavior separately |
| Jest | Mature ecosystem, snapshots and mocking; Next-specific setup available | More transform/configuration work in some ESM projects |
| Mocha + Chai/Sinon | Flexible modular test stack | Assemble mocking/assertions/transforms and conventions separately |
| **React Testing Library + user-event + jest-dom** | Tests observable DOM behavior and accessible interaction | Not a real browser layout/engine; not ideal for testing implementation details |
| Enzyme / shallow-render-style tests | Legacy implementation-level testing | Couples tests to component structure; verify React compatibility |
| **jsdom** | Lightweight DOM-like environment for component tests | Does not implement all actual browser behavior |
| Happy DOM / real browser test mode | Alternative simulated DOM or actual browser | Validate compatibility/accuracy; real browser tests cost more |

**Decision:** Node tests for pure resolver logic, Vitest/RTL for feature and component tests, and Playwright for real browser/Next integration. Vite here is a test and Storybook bundler, not a competing production frontend server. Use real component behavior, not excessive snapshots or private implementation assertions. See [Vitest guide](https://vitest.dev/guide/) and [Testing Library](https://testing-library.com/docs/).

### 21.18 API mocking

| Alternative | Strength | Limitation |
| --- | --- | --- |
| **MSW** | Mock at network boundary; share scenarios between component development and tests | Mock contract can drift; requires real integration tests |
| Mock fetch/Axios functions | Quick isolated unit tests | Couples tests to transport implementation; may miss actual request behavior |
| WireMock / dedicated mock server | Strong HTTP-level fixtures across Java and JS clients | Additional service setup and fixture maintenance |
| OpenAPI-generated mock servers (e.g. Prism) | Contract-driven response scaffolding | Complex business behavior and authorization need explicit scenarios |
| Real Spring Boot for all tests | High backend fidelity | Slower and more coupled; not ideal for independent UI development |

**Decision:** MSW for frontend development and tests, Spring Boot integration for authorization and actual business contract verification. Use shared synthetic fixtures, test error/status cases and ensure mocks do not mask tenant isolation defects.

### 21.19 End-to-end testing

| Alternative | Strength | Limitation |
| --- | --- | --- |
| **Playwright Test** | Browser contexts, projects, tracing, locators and auto-wait assertions; Chromium, Firefox and WebKit engines | Requires browser binaries, robust fixtures and CI resources |
| Cypress | Strong interactive debugging and frontend developer workflow | Evaluate cross-origin, multi-page and supported-browser requirements for the actual suite |
| Selenium/WebDriver | Established browser automation ecosystem and remote browser grids | More framework setup and test synchronization conventions |
| Puppeteer | Browser automation and scripting | Additional testing harness needed for a broad enterprise suite |

**Decision:** Playwright for tenant/product/role workflows, multiple browser contexts and trace-based debugging. Add Firefox/WebKit projects when support requirements justify them; the starter currently targets Chromium. WebKit engine coverage is not identical to physical Safari device testing. Cypress remains a valid choice for a team with established suites. See [Playwright Test/library](https://playwright.dev/docs/library).

### 21.20 Component documentation, visual regression and accessibility

| Alternative | Strength | Limitation |
| --- | --- | --- |
| **Storybook** | Isolated stories, component catalogue and design-system documentation | Separate build and providers must remain synchronized |
| Ladle / lightweight component catalogues | Simpler or faster-oriented component previews | Validate ecosystem, addons and documentation capabilities |
| Custom Next.js component showcase | Same application runtime and integration | Build catalogue features and isolation yourself |
| Chromatic / hosted visual tools | Managed baselines and visual review workflow | Pricing, privacy and CI integration considerations |
| Playwright screenshots / self-hosted visual checks | Control and existing test tooling | Maintain baselines, environment consistency and review tooling |
| axe-core integrations | Automated accessibility rule checks | Cannot replace manual keyboard, screen-reader and UX evaluation |

**Decision:** Storybook for the shared design system, with visual regression and axe checks added after the baseline is stable. Choose hosted tooling only after security/procurement review. Keep tenant themes and localization examples in stories. A component library's accessibility claims do not guarantee compliance of a composed screen.

### 21.21 Linting, formatting and code governance

| Alternative | Strength | Limitation |
| --- | --- | --- |
| **ESLint + typescript-eslint + Next config + Nx rules** | Framework-aware checks and configurable organizational dependency boundaries | Config complexity; lint rules must be maintained and enforced |
| **Prettier** | Consistent formatting, separates style from semantic lint | Additional tool; avoid conflicting format lint rules |
| Biome / Oxlint and other fast lint tools | Fast-oriented integrated lint/format workflows | Confirm exact React/Next/Nx rule coverage; not automatic replacements for custom boundary rules |
| TypeScript compiler alone | Essential type checking | Does not enforce all architectural, security or stylistic conventions |
| dependency-cruiser / custom graph rules | Flexible dependency constraints and reporting | Additional tooling; may overlap with Nx |
| Manual review alone | Human context | Inconsistent enforcement across many teams |

**Decision:** ESLint + Nx boundary enforcement, strict tsc and Prettier. Consider faster tools only when measured lint cost is a problem and equivalent checks remain intact. CODEOWNERS, protected branches and CI remain governance requirements. Do not rely on formatting as a substitute for architectural code review.

### 21.22 Spring Boot backend and Java tooling

Spring Boot is a user-provided architectural constraint; it is not necessary to replace it merely because the frontend uses Next.js.

| Alternative | Strength | Limitation for this project |
| --- | --- | --- |
| **Spring Boot MVC / Java** | Existing skills and backend ecosystem, validation/security/data integration, straightforward REST APIs | Tune blocking I/O/threading and resource pools to workload |
| Spring WebFlux | Reactive/nonblocking stack for suitable I/O workloads | Requires compatible nonblocking dependencies and reactive skills; unnecessary migration without evidence |
| Spring MVC with virtual threads | Can simplify high-concurrency blocking I/O code on supported Java/runtime | Does not increase CPU cores or remove database/resource bottlenecks |
| Quarkus / Micronaut | Alternative JVM frameworks emphasizing deployment/startup/DI choices | Migration and organizational integration costs |
| NestJS / Express / Fastify | Node/TS backend alternatives | Would duplicate or replace existing Java business services without stated benefit |
| .NET / Django / FastAPI / Go | Valid backend ecosystems | Different language, infrastructure and team skills |
| **Maven** | Convention-oriented reproducible Java build configuration | Less flexible than custom Gradle builds; familiar to Spring teams |
| Gradle | Flexible build logic and incremental tooling | Different conventions; use if existing organization standard |

**Decision:** Keep Spring Boot MVC, Java supported LTS and Maven as in the starter unless workload or organizational standards justify a change. Use Bean Validation plus domain services, Spring Security for production, and JUnit/Spring Boot Test for integration. Compare Java concurrency options under real workloads rather than claiming Node, reactive streams or virtual threads always win.

### 21.23 Persistence, tenant isolation and caching (production design, not installed)

| Option | Strength | Constraint |
| --- | --- | --- |
| Existing enterprise RDBMS (Oracle, PostgreSQL, etc.) | Transactional records, constraints and joins | Existing operational standards, licensing and schema model matter |
| PostgreSQL | Strong relational capabilities, open-source ecosystem, row-level security options | Migration/operations cost if an enterprise DB is already standardized |
| MongoDB | Flexible document structure for suitable aggregates | Requires deliberate tenant scoping, indexing and consistency/transaction design |
| Shared tables with tenant key | Lower operational overhead | Every query, join and constraint must be safely scoped |
| Schema per tenant | Stronger logical separation and customized schema possibilities | Migration and schema-management complexity |
| Database per tenant | Stronger blast-radius separation and tenant-specific backup/control | Higher operational and connection-management burden |
| No shared cache | Simpler consistency and security | Repeated expensive operations may require later optimization |
| Redis | Shared cache/session/rate-limit capabilities where justified | Additional failure modes, expiry and scope/security management |
| Local in-process cache | Fast local access for immutable/non-sensitive data | Replicas can diverge; never treat local memory as a shared authoritative store |

**Decision:** Use the organization's existing supported database if it meets transactional and isolation requirements. Choose a tenant isolation model based on compliance, workload, backup and operational needs; do not automatically pick shared tables or database-per-tenant. Prefer no new cache until a measured requirement exists. Add Redis only for clearly scoped shared cache/session/rate-limiting needs. The starter in-memory repository demonstrates behavior but is not suitable for production data.

### 21.24 CI/CD, deployment and observability

| Category | Recommended baseline | Practical alternatives / trigger |
| --- | --- | --- |
| CI/CD | GitHub Actions because the code is hosted on GitHub | GitLab CI, Jenkins, Azure DevOps or existing corporate pipelines when governance/network access requires them |
| Runtime packaging | Separate Next.js and Spring Boot deployables | Static SPA if no Next server features needed; managed Next.js hosting if enterprise networking/compliance fits |
| Containers | OCI/Docker images where infrastructure supports them | VM deployment or managed platform; no need to introduce containers solely for architecture |
| Orchestration | Existing platform; Kubernetes if justified by scale/operations | ECS/Fargate, managed app service, VM or simpler container platform; choose with operations team |
| Infrastructure as code | Existing Terraform/OpenTofu/CDK or corporate tool | No new IaC ecosystem merely for the demo; production must be reproducible |
| API gateway | Existing enterprise ingress/gateway | NGINX, Spring Cloud Gateway, Kong, managed gateway; gateway and BFF have different jobs |
| **Instrumentation** | OpenTelemetry target | Proprietary SDKs or Micrometer/Spring observations plus exporter; evaluate integration and vendor requirements |
| Telemetry backend | Existing organization monitoring | Prometheus/Grafana/Tempo, Datadog, New Relic, CloudWatch, Azure Monitor; choose by operations, cost and residency |
| Client error tracking | Existing approved monitoring, optional Sentry or equivalent | Redact PII and avoid sensitive session replay |

**Decision:** Keep GitHub Actions for the reference project. Use the organization's established production deployment environment. OpenTelemetry is preferred as a vendor-neutral telemetry instrumentation/export approach across Next.js and Java, not as a complete storage/dashboard platform. Spring Boot Actuator/Micrometer can complement it. Avoid adopting Kubernetes, a distributed tracing backend and Redis without clear ownership and requirements. See [OpenTelemetry overview](https://opentelemetry.io/docs/what-is-opentelemetry/).

### 21.25 Architecture and customization alternatives

| Approach | Where it works best | Why not default to it here |
| --- | --- | --- |
| Traditional layers / folders | Small single-product apps | Folder conventions alone do not enforce ownership or isolate ten products |
| Feature-Sliced Design | Strong feature/layer vocabulary | Good inspiration; requires explicit product/tenant extension policy |
| Atomic design | Visual component hierarchy | Does not address business domains and access |
| Fully configuration-driven UI | Repetitive simple forms/layouts | Hard to represent complex workflows without inventing a language |
| Class inheritance | Shared OO implementation | React composition and props are a better fit for independent sections |
| Explicit React composition everywhere | Unique workflows and readable small screens | Repeated structural tenant variation can spread conditions |
| **Hybrid configuration + React composition** | Similar screens with variations plus unique product workflows | Requires carefully bounded contracts and validation; chosen |
| Micro-frontends / Module Federation | Truly independent runtime deployments and teams | Additional version, routing, auth, runtime and integration challenges |
| Multiple Next.js apps in one Nx repo | Product-level deployment independence with shared source libraries | Coordination of navigation/auth and releases; good intermediate evolution path |

**Decision:** Modular monolith first, typed structural configuration where useful, dedicated React screens where necessary. Use one composition root per application/product boundary. Avoid runtime arbitrary plugin loading. Move to multiple deployables only on demonstrated release or isolation requirements.

### 21.26 Final recommended technology portfolio

| Layer | Standard for this project | Priority / status |
| --- | --- | --- |
| Framework | Next.js App Router, React | Baseline |
| Language | TypeScript strict | Baseline |
| Workspace | Nx + pnpm | Baseline |
| Runtime | Supported Node LTS | Baseline |
| UI | MUI Core + selective internal design system | Baseline |
| Styling | MUI theme, Emotion, integration cache | Baseline for MUI |
| Client server-state | TanStack Query | Standard for interactive API workflows |
| Local UI state | React state/context/URL | Baseline; no added dependency |
| Shared UI state | Zustand | Optional; included demo |
| Forms | React Hook Form + resolvers | Standard for complex forms |
| Runtime validation | Zod | Standard for runtime contracts |
| HTTP | fetch + scoped adapters | Baseline |
| API generation | OpenAPI Generator (or thin OpenAPI client after evaluation) | Production integration pending |
| i18n | next-intl | Standard if multilingual |
| Auth | Enterprise OIDC + Spring Security | Required production; provider/client pending |
| Testing | Node test, Vitest, RTL, MSW, Playwright, JUnit | Baseline test strategy |
| Component catalogue | Storybook | Standard for design system |
| Code governance | ESLint, Nx boundaries, TypeScript, Prettier | Baseline |
| Backend | Spring Boot MVC + Java + Maven | Existing constraint |
| CI | GitHub Actions | Baseline reference |
| Observability | OpenTelemetry + approved monitoring | Production requirement |
| Grid/chart/date libraries, state machines | Select based on actual feature requirements | Conditional |
| Redis/Kubernetes/micro-frontends | Existing platform or proven operational requirement | Conditional |

The current package manifest also includes supporting packages: react-dom (React browser renderer), @types packages (TypeScript declarations), @nx/devkit, @nx/next and @nx/eslint-plugin (Nx integration/tooling), @emotion/react/styled/cache and @mui/material-nextjs (MUI styling/Next integration), @hookform/resolvers (schema adapter), server-only (server module boundary marker), Vite and @vitejs/plugin-react (test/catalogue transforms), @storybook/react-vite (catalogue framework integration), and Testing Library helpers (user interaction and DOM assertions). These are integration/support dependencies rather than independent competing architecture decisions. Avoid installing alternative supporting packages without a concrete compatibility or feature reason. Review unused dependencies and remove them only after verified builds/tests.

### 21.27 Validate the choices before enterprise rollout

Run a representative pilot of two products, two tenants, a complex form, a dense results table and a unique workflow. Use the same requirements and backend fixtures when comparing alternative stacks. Record actual results rather than arbitrary percentage scores.

| Criterion | Evidence to collect |
| --- | --- |
| Maintainability | Files touched for tenant change, product addition and shared feature update; review complexity |
| Governance | Deliberately attempt invalid cross-product imports; verify CI rejection |
| Developer experience | Onboarding and feature implementation effort, feedback from multiple developers |
| UI quality | Keyboard navigation, screen reader, responsive and localized theme checks |
| Performance | Production build bundle sizes, initial render, interaction latency, API P95 and memory under load |
| Security | Tenant/role isolation, resource-level checks, cache and session switching, CSRF tests |
| Reliability | Dependency failures, retries, timeout behavior and rollback |
| Cost | Licenses, CI runtime, hosting, support, maintenance and migration effort |

Select or change libraries based on those results, security review and organizational standards. Prefer one supported default per responsibility, with documented exceptions. The recommended choices are a coherent initial portfolio, not a promise of universally superior performance.

### 21.28 Additional reference documentation

- [Next.js App Router](https://nextjs.org/docs/app) and [BFF guide](https://nextjs.org/docs/app/guides/backend-for-frontend)
- [React Router modes](https://reactrouter.com/start/modes)
- [Nx dependency enforcement](https://nx.dev/docs/features/enforce-module-boundaries)
- [MUI Next.js integration](https://mui.com/material-ui/integrations/nextjs/) and [MUI X licensing overview](https://mui.com/x/introduction/)
- [React Hook Form integrations](https://react-hook-form.com/integrations) and [TanStack Form](https://tanstack.com/form/latest/docs/framework/react/guides/validation)
- [TanStack Query alternatives](https://tanstack.com/query/latest/docs/framework/react/comparison) and [RTK Query overview](https://redux.js.org/toolkit/rtk-query/overview)
- [Vitest](https://vitest.dev/guide/) and [Playwright](https://playwright.dev/docs/library)
- [Spring Security OAuth2](https://docs.spring.io/spring-security/reference/servlet/oauth2/)
- [OpenTelemetry](https://opentelemetry.io/docs/what-is-opentelemetry/)

Official documentation is useful for feature verification; vendor comparisons are not neutral benchmarks. Evaluate all shortlisted alternatives on identical application requirements and review their current version-specific documentation and licensing before selection.

---

**Guiding principle:** Abstract infrastructure aggressively, abstract business functionality carefully, and keep ordinary React composition available. The framework is successful when it makes the correct implementation the easiest implementation without becoming a second programming language.
