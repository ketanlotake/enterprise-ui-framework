# V1 project status

**Baseline:** current unreleased demo after screen-local metadata, conditional behavior and repository cleanup. No production deployment, insurer approval or production performance certification.

## Implemented

| Capability | Current behavior / source |
| --- | --- |
| Ownership | Framework/workspace split and module boundaries — [architecture](architecture.md) |
| Scope | Four root tenants, 32 Delta children, Life and Health; exact eligibility and authorization |
| Screens | A101–A105; [catalogue](screens/README.md); next ID A106 |
| Workflow | Persistence-gated Server Action, response-selected active view, semantic destination eligibility, immutable review, receipt/version guard; conditional A102 BACK selects an eligible destination; authorized resume from last committed demo checkpoint; production Cosmos DB integration and further branch-specific rules pending |
| Shared screen components | Explicit cross-screen `sharedComponents` top slot; existing scope/conditional/action machinery; application progress derived from committed semantic state; generic skipped-stage support; business-specific branching and production integrations remain pending — [ADR-032](decisions/ADR-032.md) |
| Cross-field model updates | Typed synchronous update planning and batched validation on the current React Hook Form model; cross-section copy, response mapping, scoped dirty fields and existing committed transition guards — [ADR-033](decisions/ADR-033.md) |
| Component event bindings | Optional typed data-only bindings for configured fields/buttons/expandable sections, selected scope rules, validated active target/action compatibility and existing local action execution; integrated A101 copy, Life reset and Calculate Premium via one event-binding path, synthetic dependent lookup — [ADR-034](decisions/ADR-034.md) |
| START and actions | Mandatory START for all five screens; generic lifecycle and typed apiAction for screen-owned response mapping |
| API transport | Centralized Axios browser/upstream clients; scoped requests, runtime schema validation, no retained business cache, safe errors and cancellation |
| Conditional flow | Guarded submission results, annual payment reminder, shared reactive form/backend facts, A101 currency visibility/calculation status and A105 combined search rules with response-selected registered layout |
| Configuration | Screen-local sparse presentation, explicit shared common/product/tenant descriptors, stateless active-screen and component-only resolution, module-owned immutable rule indexes and shared product plans ([ADR-029](decisions/ADR-029.md)); two generated outputs |
| UI | Workspace templates, shared fields, product UI providers, optional paired product extensions, 13 Life design fields; ten reusable enterprise layouts (22 template IDs overall), controlled enterprise UI primitives and Storybook previews ([catalogue](basic-screen-templates.md)) |
| Backend | Local Spring Boot policy/access checks and H2 workflow draft/position/receipt; legacy direct submission remains in-memory |
| Governance | V1 development metadata, PR convention, CI and interim CODEOWNERS |

Implementation does not imply business approval. Historical test evidence: [verification](../VERIFICATION.md) and PRs #10–#12; check the exact commit's CI rather than interpreting old pending notes as current verification.

## Open production decisions and work

| Area | Status / required evidence |
| --- | --- |
| Business/domain model | Approved application lifecycle, field ownership, insurer combinations and validation |
| Persistence | Logical model, workload-based physical storage, retention, audit and tenant isolation |
| Quotation | Official rate/currency/premium contracts; disabled demo actions remain disabled |
| Transactions | Full application storage, idempotency, uncertain-write reconciliation and backend validation parity |
| Identity/security | Real enterprise SSO/access, revocation, audit and deployment security |
| Scale | Representative screens/products, measured developer change effort, workload forecast, performance SLOs and capacity |
| UX | Actual iPad acceptance, accessibility, full localization, visual regression |
| Engineering standards | Open engineering and architecture tasks in the [master backlog](future-scope.md) |
| Delivery | Actual team handles, rulesets, approvals, reproducible artifacts and environments |

## Roadmaps

[System design methodology](system-design-methodology.md) defines business/data-first phases. [Architecture charter](architecture-charter.md) defines proposed goals. The [master backlog](future-scope.md) consolidates architecture, engineering, business and operational follow-up; it does not authorize implementation or select a database.

Historical changes: [cleanup audit](cleanup-audit.md), [change journal](change-journal.md), [ADRs](decisions/README.md). Keep this page factual; do not append feature-branch progress notes after a change merges.

Hybrid consolidation: [ADR-017](decisions/ADR-017.md); CI status in its implementation PR. No comparative performance claim.

PR #29 is scoped to mounted UI retry, product-owned conditional presentation and transition performance regression tests (ADR-019). Backend implementation and refresh recovery remain unchanged and deferred; revised CI pending.

UI cleanup task branch (ADR-021): consolidation and optional dashboard count error isolation; full CI pending. No Spring Boot or OpenAPI changes. Refresh recovery and localization remain deferred.
