# Phase 0 — System design methodology and foundational goals

Status: initial design phase; methodology proposed for owner review. No physical database, production workload, insurer rules or release is approved by this document.
Relationship: [architecture charter](architecture-charter.md) defines what we aim to achieve; this document defines the decision order, evidence and exit criteria before committing to an implementation.
Scope: entire insurance application, not just UI framework. Apply the methodology proportionately to each material new capability as well as initial system design.

## How to use this methodology

Use this guide when defining a new business capability or materially changing architecture. Follow the evidence and phase gates before committing to storage, integration or runtime decisions. Routine UI changes follow the [developer guide](developer-change-guide.md). Current implementation is documented in [architecture](architecture.md); open requirements in [project status](project-status.md). Phase numbers here describe system design, not the deferred engineering standards backlog.

## 1. Foundational goals

**Business-first, data-centric, technology-last.** Understand business facts and their lifecycle before choosing their persistence technology. UI is a representation of business data, not the basis for database tables. Persistence is an early design concern, but database engine selection follows integrity requirements, access patterns, security and workload evidence. User journeys, accessibility, failure modes and developer needs inform all stages; this is an iterative decision sequence, not a waterfall.

| Goal | Design obligation |
| --- | --- |
| Data integrity first | Durable, correct committed records; atomic business operations and explicit concurrency control |
| Single source of truth | One authoritative owner per business fact; derived copies identify source, version and freshness |
| Data independence | Do not couple durable schema to screen layout or incidental framework implementation |
| Historical accuracy | Preserve relevant submitted values, effective rules/quote versions, calculated results and audit history |
| Data lifecycle | Define creation, access, update, retention, archival and legally appropriate deletion |
| Tenant isolation and security | Explicit scope ownership, permissions and protection at every server/data boundary; parenthood is not access |
| Schema and contract evolution | Compatible migrations, versioned interfaces, safe rollback or forward repair and historical readability |
| Failure containment | One tenant, module or dependency must not unnecessarily cause broader outage |
| Performance and scalability | Evidence-led five-year capacity planning, measurable user and service objectives |
| Reversibility and recovery | Restore, reconcile uncertain transactions and deploy changes safely |
| Technology replaceability | Prefer standard APIs and portable data; isolate external dependencies where it has practical value |
| Cost efficiency | Evaluate infrastructure, operational support, development and migration cost over five years |
| Developer independence | Routine safe add/modify/delete with minimal necessary files and no platform intervention |
| Readability and accessibility | Explicit contracts, predictable implementation and usable inclusive journeys |

The charter's correctness/security, file-touch, onboarding, production readiness and measurement rules remain applicable. Do not trade away data integrity or required tests for fewer files or faster rendering. No goal justifies speculative abstractions.

## 2. Decision sequence and evidence

For each step record the question, known facts, assumptions, options, decision, rationale, evidence, owner, dependencies, risks and open items. Use ADRs for material or difficult-to-reverse choices. Validate earlier assumptions when later evidence changes them.

| Order | Decision to make | Required output / review question |
| --- | --- | --- |
| 01 | Business objectives and scope | Actors, journeys, use cases, outcomes, constraints, change drivers, explicit non-goals. What problem is worth solving? |
| 02 | Domain and business rules | Glossary, entities, relationships, invariants, state transitions and examples. What must always be true? |
| 03 | Logical data architecture | Logical model, ownership/source-of-truth matrix, classifications and lifecycle. What facts exist and who owns them? |
| 04 | Persistence semantics and integrity | Transaction boundaries, consistency, concurrency, idempotency, historical snapshots, retention/recovery and conceptual schema. What must survive failure? |
| 05 | Workload and growth | Access/query patterns, current and projected demand, concurrency, skew, burst, read/write/batch mix and capacity assumptions. How will it be used? |
| 06 | Non-functional requirements | Measurable security, performance, availability, reliability, recovery, accessibility, maintainability, interoperability, observability, evolvability and cost objectives. What constitutes success? |
| 07 | System boundaries | Context diagram, business modules, owners, dependency and transaction boundaries, external integrations. What belongs together? |
| 08 | Application architecture | Use-case sequences, API contracts, data and error flow, state lifetimes, backend/BFF/UI responsibilities. How will a request execute? |
| 09 | Technology and physical persistence | Compare engines and libraries against requirements, physical schema, indexes, migration and capacity plan. Why this technology rather than a simpler alternative? |
| 10 | Failure handling and operations | Threat model, failure/recovery matrix, deployment, observability, backups, restore, rollback, runbooks and ownership. What happens when things fail? |
| 11 | Developer experience | Module conventions, public APIs, examples, testing, onboarding, and add/modify/delete scenarios. Can different skill levels work safely? |
| 12 | Architecture validation | Representative prototype, trade-off record, test evidence and stakeholder review. Does the design actually meet the goals? |

Steps 03–04 define logical storage and consistency needs; step 09 selects technology and physical schema based on those needs plus steps 05–08. Iterate as necessary. Prototype uncertain technical choices early in isolated experiments; do not treat a prototype as a production commitment. Security, operations, user experience and compliance should be investigated from the beginning, not postponed to their numbered review.

## 3. Data-first design checklist

### 3.1 Business facts and ownership
For every entity or dataset document: business definition and stable identity; authoritative system/module; create/read/update/delete actors; exact tenant/product scope and permitted sharing; sensitivity and access policy; relationships and cardinality; invariants; lifecycle/status transitions; version/time semantics; retention, deletion and archival; query and write patterns; failure/recovery behavior. Identify external system ownership before creating another master record.

Illustrative categories (not approved entities or schema):

| Category | Examples | Primary considerations |
| --- | --- | --- |
| Master | Customer, tenant, product | Identity, ownership, change history |
| Transaction | Application, policy, payment | Atomicity, durability, consistency |
| Reference | Currency, country codes | Effective versions, controlled update |
| Configuration | Product/tenant settings | Precedence, version, valid combinations |
| Historical | Submitted application, applicable rules | Reproducibility, immutable evidence where required |
| Audit | Who did what and when | Access controls, traceability, retention |
| Temporary | Draft UI state, caches | Scope, expiry, recovery needs |
| Documents | Supporting documents and policy PDFs | Secure access, retention, storage references |

Example conceptual domain: tenant, customer, product eligibility, application, insured person, product details and status history. The illustrative application lifecycle is draft → submitted → under review → approved/rejected; actual entity ownership, allowed transitions, lifecycle and cardinality require business approval. No assumption that customer identity is global or shared between tenants.

### 3.2 Persistence requirements
- Define transaction boundaries and what must commit atomically; enforce invariants on authoritative writes. Identify required isolation, uniqueness and concurrency conflict handling (e.g. optimistic version check where appropriate).
- Define durable idempotency, duplicate prevention, status/reconciliation for ambiguous write outcomes and behavior across process restart. A lost response is not proof of failed commit.
- Separate draft, submitted snapshot and current mutable reference data where their semantics differ. Preserve relevant rule/quote versions, effective dates, values and results needed to reproduce historical decisions. Do not reconstruct a past submission from today's rules.
- Define tenant ownership, data access policy and independent server enforcement; test cross-tenant reads/writes, including parent/sub-tenant boundaries. Decide whether isolation needs separate rows, schemas or databases based on actual requirements, not assumptions.
- Define monetary precision/currency, time zone and effective-date semantics, identifiers, nullability and constraints with business owners. Do not silently infer units or conversion.
- Define schema and API evolution, migration sequencing, compatibility windows, rollback/forward repair, reconciliation, backup/restore and retention/deletion (including applicable privacy and legal obligations). Historical retention is not permission to retain all personal data indefinitely.
- Separate cache/temporary state from authoritative records. Specify freshness, lifetime, invalidation and recovery for each derived copy.
- Evaluate relational storage as an initial candidate for transactional data; compare alternatives after access patterns and workload are understood. No approved engine, physical tables, indexing scheme or cloud provider yet.

### 3.3 Workload and capacity
Capture users, active concurrency, request rate, read/write/quote mix, backend fan-out, peak windows, burst, tenant skew, batch activity, data growth, payload sizes, query complexity, dependency latency and network/device mix. Record present, year-one and year-five scenarios; use ranges and sensitivity analysis when uncertain.

Illustrative demand formula: RPS = registered users × active fraction × requests per active user per minute / 60. Year-five demand = baseline × (1 + annual growth rate)^5 only if other assumptions are constant. Include separate background and downstream traffic estimates. This is offered load, not server capacity. Validate projected peak and the charter's proposed burst headroom with production-like persistent data. No actual traffic figure is assumed here.

## 4. Boundaries and technology principles

Start with the current modular-monolith direction and evaluate business modules such as customer, application, product, policy, tenant/access and audit/history. These are candidate capabilities, not mandatory packages or microservices. Backend owns authoritative rules and persistence; BFF owns thin session, request context and API adaptation; React owns interaction and temporary view/form state. Preserve platform/workspace separation and generic platform boundaries.

Candidate technologies include current Next.js/React/TypeScript, Spring Boot/Java, MUI, React Hook Form, OpenAPI and relational persistence. Object storage may suit documents if requirements justify it. Redis, messaging, distributed deployment or extra abstraction require evidence of a real need. Evaluate security/support lifecycle, performance, reliability, team skill, cost, portability and migration options. Do not select technology merely because it is popular.

## 5. Validate normal and failure paths

| Scenario | Evidence expected |
| --- | --- |
| Add, edit and remove a simple feature | Actual touched-file counts, code trace, time and tests; no unnecessary platform changes |
| Add complex product and scoped tenant variation | Clear ownership and configuration inheritance, no copied screen matrix or cross-tenant leakage |
| Remove a feature/product | Safe route/registration/permission cleanup; retained records remain accessible as required |
| Two simultaneous updates | Documented conflict behavior and preservation of invariants |
| Duplicate submit, timeout after commit, process restart | Exactly one intended business effect via durable idempotency and reconciliation |
| Dependency/DB unavailable | Bounded failure, meaningful errors, safe draft recovery and telemetry |
| Hot tenant, peak, burst and soak | Isolation, successful throughput, latency, memory, CPU, event-loop/DB health and overload evidence |
| Backup restore, migration and deployment failure | Recovery objective evidence, compatibility and tested rollback or forward repair |
| UI keyboard/tablet/mobile and accessibility | Representative usability and accessibility checks |
| Dependency upgrade and newcomer onboarding | Supported versions, readable code, repeatable safe development without platform intervention |

Use the charter's proposed metrics until stakeholders approve replacements; demo CI is not proof of production capacity, security or recoverability.

## 6. Foundational design deliverables (Phase 0 through Phase 3)

Track each item as not started / in progress / blocked / reviewed / approved, with evidence and owner. Completion of this document is not completion of the initial phase.

| Deliverable | Initial status |
| --- | --- |
| Engineering goals and proposed acceptance targets | Drafted in charter; owner review pending |
| System design methodology | Drafted here; owner review pending |
| Business scope, actors, use cases and domain glossary | Open; business validation required |
| Logical data model, ownership, lifecycle and sensitivity matrix | Open |
| Persistence semantics, integrity, isolation and history requirements | Open |
| Five-year workload and approved non-functional requirements | Open; traffic and service targets not confirmed |
| Context/module boundaries and API contracts | Current demo is reference only; validate against domain |
| Persistence technology evaluation and physical schema/migration plan | Open; do not commit a database choice before analysis |
| Security, failure, operational and recovery design | Open; production owners and requirements needed |
| Developer workflow baseline and architecture simplification plan | Open; measure representative tasks |
| Prototype and trade-off evidence, risks and implementation priorities | Open |

Phase 0 establishes goals and decision methodology. Phase 1 covers business domain and logical data architecture, Phase 2 persistence and database design, and Phase 3 system and application architecture. Review the corresponding foundational outputs, assumptions and risks with responsible owners at each milestone. Before committing to production architecture, persistence direction, boundaries and measurable acceptance criteria need defensible evidence. Open decisions must be recorded, with owner and closure criteria; unresolved critical data integrity/security issues block affected production implementation/release. A focused prototype or reversible safety improvement can proceed during discovery, but avoid expanding framework abstractions speculatively.

## 7. Immediate project sequence

1. Pause expansion of optional UI framework mechanisms. Retain existing demo and safety checks.
2. Establish business scope and logical insurance domain/data model, including ownership and historical requirements.
3. Define integrity, tenant isolation, retention, durable submission/idempotency and recovery requirements.
4. Establish five-year workload and service targets; compare persistence candidates, then design schema and migrations.
5. Validate module boundaries and contracts against data ownership and use cases.
6. Audit the existing frontend and backend against the charter; simplify unnecessary abstractions based on actual change scenarios.
7. Pilot representative screens/products; implement production foundations and validate deployment, traffic, security and recovery. Do not delay urgent safety work solely for this sequence.

The charter's Phase 0–7 roadmap implements this methodology, with safe parallel work where dependencies allow. Record decisions in the [ADR register](decisions/README.md), progress in [project status](project-status.md) and material changes in the [change journal](change-journal.md). No runtime change or production certification is implied.
