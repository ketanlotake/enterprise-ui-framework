# 01 — Executive architecture proposal

**Audience:** VP, directors, business and technology leadership.  
**Owner:** UI architecture / engineering leadership.  
**Status:** Proposed transformation narrative, backed by the unreleased V1 demonstration. It is not approval of a production investment, budget, operating model or insurer workflow.

## Executive summary

Build one reusable enterprise UI framework that supports multiple tenants, products and configurable screens while keeping application teams responsible for business presentation. Use common platform capabilities for rendering, interaction, workflow, API integration and quality controls; preserve tenant/product differences as explicit scoped composition instead of cloning entire applications.

The business case is to reduce repeated engineering work, concentrate reusable safeguards, and enable faster controlled product and tenant change. These are **target benefits**, not measured savings. The current prototype establishes a path to validate these outcomes.

## Why change

The anticipated scale is approximately 50 numbered screens, 5–10 products and a hierarchical tenant model. Planning assumptions for a representative screen are roughly 60% common, 20–30% product-specific and 10–20% tenant-specific. These estimates motivate the architecture; they are not measurements of the existing production estate.

A fully materialized root-tenant/product/screen matrix grows with every dimension; copying common fields, workflow behavior and presentation rules across combinations increases maintenance exposure. The proposed approach authors only genuine variations. Existing-system duplication, delivery cycle and incident costs must be measured before claiming an improvement.

| Dimension | Risk of separately authored variants | Proposed target |
| --- | --- | --- |
| Product and tenant change | Similar edits scattered across many variants | Sparse, explicit scoped variation near the owning screen |
| User experience | Divergent interaction, branding and error patterns | Shared design system, templates, controlled branding |
| Workflow | Client behavior inconsistent with persisted application progress | Backend-acknowledged transitions and active view resolution |
| API integration | Screen-specific transports and repeated response handling | Standard request lifecycle with typed, screen-owned response projection |
| Platform evolution | More custom abstractions and global mutable state | Small functional contracts, request isolation and immutable definitions |
| Governance | Hard to trace reasons for changes | Decision records, capability baseline, source-linked design and exact-revision evidence |

## Target system

```mermaid
flowchart LR
    Users[Users / tenant and product context] --> Portal[Authorized UI portal]
    Portal --> Framework[Reusable UI platform]
    Config[Screen-owned common and scoped variations] --> Framework
    Framework --> Browser[Active React screen and workflow]
    Browser --> UI[Typed UI interaction and API actions]
    UI --> BFF[UI server / BFF and service boundary]
    BFF --> Backend[Existing supporting backend]
    Backend --> BFF
    BFF --> Browser
```

The platform team owns generic rendering, typed contracts, configuration composition, state lifecycle, transport and engineering safeguards. Application teams own screen, product and tenant business presentation. The backend remains authoritative for durable business data, access and committed workflow decisions. The proposal is UI-first: it neither requires a backend redesign now nor claims that the demo database is the approved production store.

## What the demonstration proves and does not prove

The V1 demonstration includes numbered screens A101–A105, four root tenants plus 32 subtenants and two products; active-screen composition, shared components, typed events, cross-field model updates, Axios-based API integration and persistence-gated navigation are represented. See the [current capability baseline](02-framework-capabilities.md) for each capability and limitations.

Production identity, business model and insurer calculation contracts, durable persistence, representative load, accessibility, operational readiness and exact-revision acceptance remain separate decisions. A green demo CI is not a production readiness certificate.

## Technology and design rationale

Explain the design in execution order: browser entry → server authorization → scoped configuration → screen/UI rendering → model and component events → API/BFF → backend acknowledgement → response mapping and UI update. [System design](03-system-design.md) shows the complete flow. [Architecture decisions](04-architecture-decisions.md) explains alternatives, selection criteria and trade-offs; the [complete decision register](decisions/README.md) preserves the original comparison history.

The strategic choices are hybrid SSR/CSR, active-screen delivery, sparse screen-local composition, request-scoped execution, centralized typed Axios transport for business HTTP and durable acknowledgement for screen transitions. The chosen approach retains explicit ownership and safety over implicit magic or redundant caches.

## Value hypothesis and how to validate it

| Outcome | Evidence to collect | Acceptance discussion |
| --- | --- | --- |
| Faster onboarding and screen delivery | Time and authored production files changed for comparable add-screen, add-product and add-tenant tasks | Compare like-for-like tasks and teams; report median and variation |
| Less duplication / simpler maintenance | Repeated business descriptors, component reuse, change fan-out and review effort | Preserve mandatory variants and avoid moving complexity into the platform |
| Reliable workflow | Rejected, timed out and uncertain-write transition tests; resume and idempotency evidence | No movement to a screen without the required valid acknowledgement |
| Responsive experience | Production-build first render, transition and interaction latency; representative concurrency | Agree target workload and SLOs; do not report unmeasured speedup |
| Easier governance | Traceable ADRs, ownership, CI and reviewed capability status | Material design and behavior changes retain evidence and independent review |

See [engineering governance](06-engineering-governance.md) and the [proposed architecture charter](reference/design-foundations.md#architecture-charter) for full criteria.

## Delivery and leadership decisions

Use the [roadmap](07-roadmap.md) for phased delivery and the existing [master TODO list](future-scope.md) for work-level acceptance criteria. Keep changes UI-first. Evaluate representative business scenarios before scaling the catalogue or committing production investments.

Leadership decisions requested when presenting:
- Agree the reusable UI platform direction and platform/application ownership boundary.
- Agree which representative tenant/product/screens validate the benefits.
- Agree the business and engineering success measures and required approval gates.
- Allocate owners for unresolved production dependencies and risk assessment; cost and timeline require separate estimation.

## Suggested VP presentation sequence

1. Change drivers and expected scale.
2. Target architecture and ownership.
3. Current capabilities and live demonstration (A101 to A102).
4. Browser-to-backend-to-browser design and resilient navigation.
5. Alternatives evaluated and decisions made.
6. Value hypotheses, verification, risks and phased delivery.
7. Leadership decision and next milestones.

Each section links to a maintained source, so the presentation can be generated from documentation instead of creating a parallel set of claims.
