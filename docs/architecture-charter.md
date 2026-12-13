# Architecture charter — five-year engineering goals

Status: **V1 development design baseline, proposed for owner review; not an approved production acceptance baseline.**  
Planning horizon: five years from production launch; review quarterly and after major incidents.  
Scope: Next.js/React/TypeScript portal and Spring Boot integration; platform, workspace, backend, QA and operations.  
Authority: this charter governs future design and refactoring decisions. It does not certify the current demo or approve production release.

## How to use this charter

This is a target/decision document, not a description of implemented runtime behavior. For the actual code baseline read [architecture](architecture.md); for open work read [project status](project-status.md). Use sections 1–3 for design direction, 4–7 for measurable objectives and quality requirements, and 8–10 for review and implementation planning. Do not treat proposed thresholds as measured results.

## 1. Mission

Make it easy for developers of different experience levels to add, modify and remove business features safely, with the fewest necessary changes to existing files. Deliver a fast, understandable, secure, reliable application that can be operated and evolved for at least five years.

The framework exists to make ordinary feature development easier and more consistent, not to maximize configuration, reuse, abstraction or the number of framework features. Prefer the simplest solution that satisfies verified requirements.

Planning assumptions: approximately 50 screens, 10 products, 4 root tenants and additional sub-tenants; substantial common functionality, with real product/scope differences. Multiple development teams and a platform team own separate responsibilities. 2,000 root-tenant/product/screen combinations are a theoretical matrix, not 2,000 screens to implement. Tenant eligibility and projected traffic are not yet approved.

## 2. Priorities and decision order

1. **Correctness, security and data integrity:** tenant isolation, permissions, authoritative validation, durable writes and recovery must never be traded for fewer files or faster rendering.
2. **Change locality and usability for developers:** a routine change should be understandable, localized, testable and reversible, with no platform modification.
3. **Readability and predictability:** explicit types, ordinary React and TypeScript, clear names, visible execution paths and one authoritative source per fact.
4. **Performance, reliability and operability:** meet measured end-user and service objectives; fail predictably and recover safely under load or dependency failure.
5. **Low ownership cost:** minimize duplicated business code, custom infrastructure, dependencies and special knowledge; use measured evidence rather than raw line count.

These are joint acceptance criteria, not permission to neglect a lower-ranked goal. A trade-off requires an explicit rationale and evidence. A single file that mixes unrelated concerns is not maintainability.

## 3. Architecture direction: lightweight, code-first platform

Retain a modular monolith with explicit platform/workspace boundaries and a thin BFF; Spring Boot owns business authority, data access and persistence. Use React, Next.js and the existing ecosystem directly wherever practical. No separate microfrontend or custom rendering language unless a measured operational need justifies it.

| Platform owns (generic) | Workspace owns (business) |
| --- | --- |
| Design primitives and tokens, common loading/error patterns | Business screen JSX, forms, domain components and screen templates |
| Request isolation, typed HTTP transport, safe timeouts/error mapping and telemetry hooks | Product-specific validation, UI rules, calculation/service adapters |
| Minimal typed scope resolution, inheritance and reusable configuration helpers | Tenant/product definitions, actual overrides and eligibility metadata |
| Dependency boundaries, scaffolding, tests and developer conventions | Routes, feature registrations, screen IDs and workflow stages |

Backend independently enforces permissions and rules. Presentation is not authorization. No platform module may name a product, tenant, business field or numbered screen. Registrations and business contracts may name what they own. One directional dependencies; no circular imports or private cross-project imports. Default to normal framework/library APIs rather than wrapping every API.

### A small public surface

A developer should learn ordinary React/TypeScript, standard page/form patterns, a small set of supported platform exports, and the business module they are changing. They should not need to understand composition indexes, request timing internals or unrelated tenant code. Provide one working feature example, a short change cookbook, and readable errors with file/scope hints. Generators are conveniences, not mandatory opaque code generation.

Use normal JSX for structure and behavior. Typed, deployment-versioned TypeScript overrides are appropriate for real inherited differences such as labels, options, visibility of optional UI, defaults, supported constraints and template/renderer selection. Do not turn every field, event, calculation or layout into a configuration property. Existing typed structural operations are permitted only for demonstrated multi-scope reuse; prefer straightforward component composition for local changes. No runtime application configuration JSON, custom DSL, rule interpreter, or reflection-based discovery of business code. Keep security-sensitive validation outside optional presentation.

Consolidate overlapping registries and remove application-managed business caches per ADR-015; preserve required type safety, lazy loading and server/client boundaries. A new product-specific behavior should be owned by that product. An ordinary business change is not a reason to extend the platform.

## 4. Changeability objectives and measurement

Targets below are initial **engineering acceptance targets**, not claims of today's implementation. Count manually authored production source/configuration files, including new, modified and deleted files; count existing-file edits separately. Also report tests, docs, generated outputs and cross-team/platform changes separately. Never omit required tests/docs or combine unrelated responsibilities to meet a count. Cross-contract or genuinely multi-feature changes can legitimately exceed a target; explain why and reduce unnecessary fan-out.

| Representative change (existing supported capability unless noted) | Desired production files touched | Existing files edited | Platform edits |
| --- | ---: | ---: | ---: |
| Change one inherited tenant label/default/options | 1 | 1 | 0 |
| Change a product-specific field label or local layout | 1–2 | 1–2 | 0 |
| Add/remove an optional UI-only field in one feature (no API change) | 1–3 | 0–3 | 0 |
| Add a simple screen using a current template and existing services | 2–4 | 1–2 | 0 |
| Remove an independent screen (route/registration/references removed) | 2–4 | 1–3 | 0 |
| Add a tenant/sub-tenant using inherited behavior | 1–2 | 0–1 | 0 |
| Add a product reusing existing workflow/contracts | 2–4 | 1–2 | 0 |
| Change a genuinely common UI component | 1 shared implementation | 1 | Only if platform-owned |
| Change an API/business field or durable storage contract | No artificial cap | Report impacted contracts, client and backend | Normally 0 |

Add/delete means complete lifecycle: clean up registrations, obsolete exports, routes, unreachable branches, tests/specs and generated references; assess permissions, existing data and compatibility before removing business fields or published endpoints. A disabled feature must not silently leave unauthorized routes available. Do not remove valid tests merely to shrink the codebase.

Measure these scenarios on real tasks. Record per PR: feature type, hand-authored production file count, existing files changed, platform files, test/doc/generated file counts, hours to implement and review, regressions, and reason for exceeding the target. Track p50/p90 fan-out and time, not just total LOC. Initial pilot goal: at least 80% of routine changes fit the target range, with zero platform edits for supported business changes. Compare equivalent behavior and consistently formatted code when assessing duplication or LOC; do not reward minified code or excessive indirection.

## 5. Developer experience and quality

Initial onboarding acceptance: a developer familiar with React/TypeScript but new to this repository can run the local app, trace one screen from route to service and complete a small scoped change with tests within one working day, using the README and cookbook without needing platform-team intervention. A simple inherited screen should be possible by day two. Validate this with developers of varying experience; provide pairing and documentation rather than assuming identical skill.

- Prefer descriptive names, small cohesive functions, explicit parameters, immutable shared metadata and request/form-local mutable state. No silent fallback for an invalid or unauthorized scope; fail with an actionable diagnostic.
- Keep strict TypeScript and module boundaries. Avoid untyped escape hatches, deeply nested conditional chains, giant common modules and hidden global state. Standard formatting must be reviewable.
- Reuse a shared business component when semantics match, not merely because fields look similar. Keep unrelated business changes independent; avoid generic service or component interfaces with unused lifecycle hooks.
- Automate easy-to-make mistakes with checks and examples rather than adding layers. CI should reject invalid configuration, cross-boundary imports and contract regressions; test default, inherited and exceptional scopes, plus negative/security cases.
- Each production defect should have an appropriate regression test. Remove obsolete implementation and superseded tests in the same change while preserving meaningful behavior coverage.

## 6. Production quality objectives

The following are **provisional design and release acceptance targets**. Product/operations/security owners must confirm traffic, supported devices, geography, dependencies, service boundaries and business criticality before the first production release. Current CI smoke limits and synthetic demo benchmarks remain as documented; they are not these service objectives. Measure production-mode artifacts on representative infrastructure, not dev-mode compilation.

| Attribute | Proposed target and evidence |
| --- | --- |
| User-perceived speed | Real-user p75 LCP <= 2.5 s, INP <= 200 ms, CLS <= 0.1 on supported tablet/mobile/desktop, segmented by route/device/network. Collect field data and synthetic critical journeys. |
| Screen interactions | p95 screen-to-ready <= 2 s for warm authorized navigation under agreed load; local in-memory step transitions p95 <= 300 ms. Define ready as usable primary controls, not just a loading skeleton. |
| API response | p95 <= 500 ms and p99 <= 1.5 s for ordinary reads and non-quote synchronous writes at agreed peak load; measure end-to-end BFF path including auth and validation. Separately budget externally dependent quote/calculation operations, with clear pending/timeout states. |
| Availability | Initial 99.9% monthly successful service availability for eligible requests, measured at the user-facing boundary; define maintenance policy, dependency failures and error-budget accounting explicitly. |
| Reliability | < 0.1% unexpected application/service errors at agreed normal/peak load, excluding legitimate client validation/authorization failures; overload measured separately, not hidden from availability. Zero known critical correctness/security defects at release. |
| Capacity | Establish approved concurrent users, requests/s, read/write/quote mix, burst and data growth per tenant; demonstrate projected peak plus 2x burst headroom on production-like persistent data without isolation failure, resource exhaustion or lost/duplicated writes. |
| Accessibility and devices | Target WCAG 2.2 AA for relevant flows; keyboard, screen reader, zoom, focus, iPad portrait/landscape and narrow viewport testing. Define supported browser/device matrix. |
| Recovery | Propose RTO <= 60 min and RPO <= 15 min for persistent business data, subject to business/legal approval; prove restore and rollback drills. Acknowledged successful financial/application writes require durable consistency and no duplicate side effects; disaster-recovery RPO is not permission to lose acknowledged transactions. |

Traffic sizing must be evidence-led. Before release, define current, year-one and year-five workload forecasts (average/peak/burst RPS, users, per-tenant skew, data sizes, seasonal spikes, response sizes and third-party latency). Run ramp, steady peak, burst, noisy-neighbor, saturation and multi-hour soak tests; capture success/error rates, p50/p95/p99, event-loop lag, CPU, heap/RSS/GC, JVM threads, DB pool/locks, queue depths, dependency timeouts. Test failure/recovery and rolling deployment while under load. Record instance resources, replica counts, database, workload and exact commit. Set safe limits from results; do not invent a throughput claim or hardcode a five-year RPS forecast.

Use stateless horizontally scalable portal and backend instances where possible. Bound concurrency, request bodies, pagination and timeouts; shed excess load predictably, with fair per-tenant controls and deployment-wide limits where required. Avoid indiscriminate eager loading, speculative prefetch and per-user global state. Do not retain runtime resolved configuration, variants or business responses in application caches; improve indexed resolution and measure cost. Scale bottlenecks after profiling; no distributed system just to anticipate growth.

## 7. Error handling, security and operational baseline

Every screen and API must have predictable loading, empty, validation, forbidden, not-found, failure and recovery behavior. Use route error boundaries and focused component recovery where useful; preserve drafts on recoverable failures, show actionable messages and correlate support references. Do not swallow exceptions, expose stacks, credentials, raw PII or internal service messages to the browser.

A thin shared request boundary maps errors consistently: 400 malformed/invalid request, 401 unauthenticated, 403 unauthorized, 404 missing or concealed resource per policy, 409 conflict/idempotency mismatch, 429 rate limit (Retry-After where meaningful), 5xx dependency/server failure and 503/504 overload/timeout as appropriate. Define typed stable error codes and field issues in the API contract; do not silently turn failures into success. Log structured sanitized correlation IDs and cause at the owning boundary; preserve request context across async calls and trace across BFF/backend. No blind retries for mutations or ambiguous outcomes; use durable idempotency and a status/reconciliation path. Only bounded, backoff-based read retries where justified.

Production requires real identity provider integration, least-privilege authorization at every server boundary, TLS, secret management, CSRF/XSS/input safeguards, rate limiting, dependency/security scanning, sensitive-data redaction, auditable access/change history, scoped database operations and independent backend validation. Mandatory controls cannot be bypassed by tenant presentation. Demo auth, in-memory data and disabled insurer functions are release blockers for corresponding real flows.

Production telemetry: correlated traces, metrics and sanitized logs; dashboard for availability, latency, saturation, errors and per-scope behavior without unbounded high-cardinality or sensitive labels. Define alert ownership, severity, runbooks, dependency escalation, on-call and incident review. Build immutable artifacts with pinned dependency lockfiles, automated security checks, safe migration/rollback strategy, staging smoke checks and deployment health/readiness probes; require approvals for production. Verify rolling restart, configuration-version consistency, backup restoration and failed dependency behavior.

## 8. Five-year maintenance policy

- Quarterly: review change fan-out, onboarding feedback, duplicated logic, incident history, capacity headroom and unused abstractions. Prefer consolidation/removal over feature accumulation.
- Monthly: review dependency/security advisories, supported Node/Java/Next/React and Spring versions, patch cadence, service/error budgets and load forecasts. Plan upgrades before support ends; critical vulnerabilities follow risk-based urgent remediation.
- At least annually and before a major release: review capacity/cost forecasts, disaster recovery and load/soak evidence, accessibility, data retention/permissions, upgrade/migration rehearsals, ownership and support readiness.
- Keep public extension contracts small, documented and backward compatible where published. Use explicit deprecation and migration periods, contract tests, feature flags with expiry/owner, and immutable release artifacts. No tenant/product/team forks of the codebase.
- If availability or error budgets are exhausted, prioritize reliability work over nonessential features. Revisit topology only with evidence; independent deployments require genuine isolation/release/scale needs.

## 9. Architecture review and definition of done

New abstractions must demonstrate actual repeated use or a mandatory safety boundary; normally two or three independent real use cases. Document the simpler alternative, existing library capability, expected file/complexity savings, ownership, failure modes and migration/removal path. Do not generalize for hypothetical products, duplicate existing library APIs or add a registry solely for uniformity. Complexity that cannot be explained by the developer cookbook is a warning sign.

For every PR, describe what changes and why, expected versus actual change fan-out, whether a simpler solution exists, public contract and security effects, error/loading/recovery paths, tests, performance impact and rollback/removal approach. Mark non-applicable sections with a reason. Keep documentation current, no dead code or tests of removed behavior, and obtain required owner review and green CI. Performance-sensitive changes need comparable before/after evidence, not just successful build. No weakening CI or skipping security checks for speed.

## 10. Implementation plan (not implemented by this charter)

**Phase 0 — architecture goals and methodology:** follow [system design methodology](system-design-methodology.md): business objectives and logical data ownership/lifecycle first, then persistence semantics, workload, quality goals, boundaries, technology and validation. Do not select storage technology or expand the framework ahead of evidence. The foundational goals and exit criteria in that document supplement this charter. Existing demo remains a reference; reversible prototypes and safety work may proceed during discovery.

1. **Phase 1 — Business domain and logical data architecture:** identify capabilities, use cases, entities, ownership, lifecycle, sensitivity, historical needs and access patterns. Review with business owners.
2. **Phase 2 — Persistence and database design:** establish transactions, integrity, concurrency, idempotency, recovery, workload and data growth; evaluate storage choices, schema and migrations.
3. **Phase 3 — System and application architecture:** confirm module ownership, API contracts, security, non-functional requirements and execution paths against the data model.
4. **Phase 4 — Framework assessment and simplification:** inventory public APIs, registries, dependencies and unused exports; measure add/edit/delete scenarios and remove demonstrated redundancy. Reversible behavior-preserving simplifications may proceed earlier.
5. **Phase 5 — Business implementation:** deliver representative real use cases and products against approved contracts; validate developer independence and scope behavior.
6. **Phase 6 — Production engineering:** complete security, durable operations, telemetry, accessibility, capacity, deployment and recovery foundations. Address safety and operational requirements throughout earlier phases.
7. **Phase 7 — Production acceptance:** test projected traffic, failures, restore and release readiness; require approved service objectives, recorded evidence and owner approvals.

Phases are review milestones, not a waterfall. The Phase 0 document is a methodology, not an assertion that all detailed design outputs have been delivered. The initial reference implementation remains a demo.

Track follow-up work in [project status](project-status.md), [architecture handbook](architecture.md), [development workflow](development-workflow.md) and the ADR register. Existing implementation and CI evidence are documented separately. This charter does not change runtime, approved product rules, V1 version, production targets agreed with stakeholders, or release status.

## Engineering principles and project rules
The [coding standards](coding-standards.md) distinguish industry-established principles, selected architectural patterns and mandatory project choices. Apply all SOLID principles, KISS, YAGNI, DRY, cohesion, loose coupling, composition, explicit dependencies, immutability, security, accessibility, testability and evidence-led optimization where relevant. Functions and classes are both valid; no forced programming paradigm. Retain the owner-directed no-business-cache and no-browser-storage rules in ADR-015. Do not add layers merely to demonstrate compliance.
