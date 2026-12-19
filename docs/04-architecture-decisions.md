# 04 — Architecture and technology decisions

**Audience:** enterprise architects, principal engineers and technical reviewers; use the executive proposal for leadership-level summary.  
**Owner:** architecture maintainers.  
**Purpose:** explain how the architecture was selected in the same execution order as [system design](03-system-design.md).

## How decisions are arrived at

Establish objective, business facts and authoritative ownership; identify alternatives and constraints; compare changeability, readability, maintainability, execution cost, isolation, reliability and complexity; choose the smallest safe design; record consequences, evidence and what would justify revisiting it. The [design foundations](reference/design-foundations.md#system-design-methodology) describe the full methodology.

This page is an index of the current design direction, not a replacement for the original comparisons. The [complete decision register](decisions/README.md) retains the ADR files, including proposal and supersession status. A historical task-branch note or successful CI on a past revision is not current verification.

## Decisions in runtime order

| Design stage | Alternatives / design question | Current selected direction and trade-off | Original reasoning |
| --- | --- | --- | --- |
| Foundation | Modular architecture vs other deployment/module shapes; source layout at 50 screens and 10 products | Modular framework/app ownership; one folder per product, tenant and screen, screens grouped by business area, two import aliases; retain simple source and dependency boundaries, not gratuitous services | [ADR-001](decisions/ADR-001.md), [ADR-008](decisions/ADR-008.md), [ADR-014](decisions/ADR-014.md), [ADR-040](decisions/ADR-040.md) |
| Browser and UI delivery | Server/client responsibility split, whole-catalogue vs active-view preparation | Hybrid server/client design; server prepares authorized active view, mounted browser owns interaction. Requires explicit boundary and projection | [ADR-016](decisions/ADR-016.md), [ADR-017](decisions/ADR-017.md) |
| Server context and object lifetime | Mutable shared instances, per-request rebuilt indexes, pools/DI container, resolved cache, immutable plans | Stateless request context and finite module-owned immutable definitions; avoid user-specific shared state, repeated static allocations and unnecessary caches | [ADR-003](decisions/ADR-003.md), [ADR-015](decisions/ADR-015.md), [ADR-029](decisions/ADR-029.md) |
| Configuration ownership | Screen-first, tenant-first, product-first, workflow-first/centralized, hybrid layouts | Retain numbered screen-local sparse composition and shared scope fragments; selected lazy loaders and explicit precedence. Hierarchy alone does not prove speedup | [ADR-006](decisions/ADR-006.md), [ADR-012](decisions/ADR-012.md), [ADR-026](decisions/ADR-026.md), [ADR-027](decisions/ADR-027.md), [ADR-036](decisions/ADR-036.md) |
| Screen and component construction | Copied variants vs scoped component/template composition; serial vs dependency-aware resolution | Explicit shared/common/dynamic descriptors, workspace templates and product binding, overlap independent imports without bypassing dependencies. Requires compatible contracts | [ADR-005](decisions/ADR-005.md), [ADR-007](decisions/ADR-007.md), [ADR-024](decisions/ADR-024.md), [ADR-025](decisions/ADR-025.md), [ADR-032](decisions/ADR-032.md), [ADR-039](decisions/ADR-039.md) |
| UI model, rules and events | Implicit handlers/global state vs typed explicit bindings and mounted model | Screen-owned typed rules/actions and cross-field synchronization, protected capability boundaries; avoid a generic expression runtime | [ADR-013](decisions/ADR-013.md), [ADR-022](decisions/ADR-022.md), [ADR-033](decisions/ADR-033.md), [ADR-034](decisions/ADR-034.md) |
| API integration | Fetch, Axios, Ky, ofetch; server-state/query alternatives | Axios HTTP clients with typed endpoint/schema/action mapping; screen lifecycle owns active request state; remove unused query provider rather than retain a global abstraction. Native Next Server Actions continue for transitions | [ADR-028](decisions/ADR-028.md), [ADR-035](decisions/ADR-035.md) |
| Backend contract and transition | Client-selected speculative movement vs committed backend-acknowledged destination | Mandatory START and persistence-gated response-driven transitions; independent server validation and authorization, no optimistic navigation | [ADR-011](decisions/ADR-011.md), [ADR-030](decisions/ADR-030.md), [ADR-031](decisions/ADR-031.md) |
| Response and recovery | Inline mapping and speculative update vs typed projection and acknowledged navigation | Screen-owned response composition, mapped mounted updates, validated error and scoped explicit retry; refresh recovery limitations remain | [ADR-019](decisions/ADR-019.md), [ADR-023](decisions/ADR-023.md), [ADR-027](decisions/ADR-027.md) |
| Cross-cutting delivery and simplification | Loose changes vs defined review and evidenced cleanup | Review governance, explicit ownership, scoped releases, remove proven unused logic without sacrificing contracts | [ADR-004](decisions/ADR-004.md), [ADR-018](decisions/ADR-018.md), [ADR-021](decisions/ADR-021.md), [ADR-035](decisions/ADR-035.md) |

## Detailed comparisons to use when presenting

- [Configuration and ownership comparison (ADR-026)](decisions/ADR-026.md) and [composition alternatives (ADR-027)](decisions/ADR-027.md): file growth, code duplication, readability, maintainability and performance considerations for the planned combinations.
- [HTTP and API library comparison (ADR-028)](decisions/ADR-028.md): transport feature and option comparisons, typed request/response mapping; see [ADR-035](decisions/ADR-035.md) for the query provider refinement.
- [Object lifecycle and concurrency comparison (ADR-029)](decisions/ADR-029.md): allocation, immutable sharing, request scope, isolation and rejected alternatives.
- [Hybrid consolidation (ADR-017)](decisions/ADR-017.md): server/client responsibility and implementation composition.

Never invent comparison percentages, performance measurements, business approval or options not in the record. Use source, revision-linked tests and measured workload evidence to justify claims. Append a new material decision using the [ADR template](decisions/template.md) and update the existing register; supersede rather than erase historical reasoning. The [master TODO list](future-scope.md) tracks undecided work.
