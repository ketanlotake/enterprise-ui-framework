# V1 project status

Status as of 2026-12-11: unreleased development; no approved production release. This page tracks capabilities and open work, not release numbers.

| Area | Current state |
| --- | --- |
| Framework/workspace separation | Implemented; platform code does not import workspace |
| Screen catalogue | A101–A105 implemented demo screens; next planned ID A106 |
| Tenant/product model | Four root tenants, 32 Delta sub-tenants, Life and Health demo products |
| Registration and confirmation | Shared workflow, independent draft, immutable review snapshot, submission guard |
| Screen action lifecycle | Mandatory START for A101–A105, entry loading/retry/cancellation, optional action helper, component-owned queries/mutations and typed workflow navigation; latest feature branch verification pending |
| Life design | 13 input/display fields; demo conditions; insurer rates and calculation actions disabled |
| Scoped screen templates | Workspace registry for A101–A105; inherited layout and properties; CI/owner review tracked in PR |
| Typed configuration | One definition per tenant and product, automatically derived presentation layers, direct TypeScript indexes and generated Java properties, bounded server caches and route snapshots; CI evidence in PR |
| Component-driven workflow | Shared A101–A103, standard derived plans, typed paired design/panel extensions, default coverage and exceptional scoped replacement; CI/owner review pending |
| Product eligibility | Optional exact allowedTenants, eligible selector, server checks and eligible backend policy generation; existing product scopes unchanged; CI pending |
| Component configuration | Exact registered IDs, scoped labels, controls, options, defaults, constraints, supported ordering and visibility; unregistered widgets need adapters |
| Backend | Spring Boot demo validates tenant policy/configured constraints; stores sample customer in memory, not full application |
| Development governance | Fixed V1 metadata, Conventional Commit PR policy, review template, interim CODEOWNERS |
| Release | Trunk-based strategy documented; no release branch/tag/pipeline for production |

## Architecture goals and open work

See [architecture charter](architecture-charter.md) for the proposed five-year goals, lightweight direction, changeability and production gates. The charter is not evidence that the targets are met. A targeted source-layout simplification consolidates existing tenant and product overrides; full domain/production redesign remains pending. The initial phase is [system design methodology](system-design-methodology.md): establish business/domain and logical data architecture, integrity/lifecycle, workload, storage evaluation and validated boundaries before targeted implementation and framework simplification. No broad rewrite.

## Open work and decisions

| Item | Status / dependency |
| --- | --- |
| Phase 1 business/domain and logical data model | Open: business-approved ownership, state transitions, integrity, history, retention and tenant isolation |
| Phase 2 persistence selection and physical schema | Open: assess workload and requirements before choosing storage, migrations and transaction design |
| Architecture changeability/onboarding baseline and simplification pilot | First reversible configuration simplification implemented in feature branch; broader representative task measurements and review remain open |
| Workload forecasts and service objectives | Pending stakeholder approval; proposed thresholds in charter, no production capacity claim |
| Official insurer rules, rate retrieval and premium calculation | Blocked on business/API specification |
| Full application persistence, durable idempotency and quote enforcement | Pending implementation; demo is not production-safe |
| Full UI component adapter coverage | Partial; expand only with explicit supported contracts and tests |
| Screen design visual regression and tablet verification | Require actual browser evidence for current revision |
| Real authentication/authorization, production data isolation and audit | Pending external integration |
| Performance benchmark, telemetry, production sizing | Pending measured results |
| Actual team handles, GitHub rulesets and required reviews | Repository administrator configuration needed |
| Two historical merged feature branches | Pending deletion; connector lacks deletion operation |
| Production release artifacts, registry, environments and approvals | Not configured; requires release-owner decision |

See [verification evidence](../VERIFICATION.md), [development workflow](development-workflow.md) and [decisions](decisions/README.md). Update this list as facts change.

First-render work: production-mode browser benchmark, timing, idle screen preloads, streaming dashboard count and deferred registration tabs; evidence in feature PR CI. See [first-render performance](first-render-performance.md).

## Screen-owned configuration increment

The feature branch localizes the five screen metadata descriptors and their sparse tenant/product presentation overrides; page configuration resolves only the requested screen, with existing workflow and backend policy semantics. Existing generated scope and Java configuration outputs are retained; no generated screen or component registry is introduced. See [screen-owned configuration](screen-owned-configuration.md). Full CI and owner review remain required before merge.

## Conditional screen flow

PR #10 merged after all required CI passed. The subsequent feature branch adds typed guarded workflow result selection, entry presentation after START (A102), and live scoped query-driven presentation (A105). Dynamic patches are UI-only and instance-local; no new API or generated registry. See [conditional screen flow](conditional-screen-flow.md). PR #11 merged after full CI passed.

## Repository cleanup increment

Removed the obsolete global configuration aggregation and indexes, unused compatibility contracts and screen ID forwarding modules. Both compiler and runtime now resolve the screen-local configuration; the two existing generated outputs remain subject to byte-for-byte verification. Removed the unused mock fixture module and the Zustand dependency used only for a navigation toggle; local React state preserves the menu and per-workspace QueryClient isolation remains. See [cleanup audit](cleanup-audit.md). Latest cleanup CI and owner review required.

## Deferred engineering standards (cleanup roadmap Phase 2)

Recorded in [future scope](future-scope.md). All engineering standards improvements are deferred; this is distinct from the system-design persistence Phase 2 above. No implementation is included in the cleanup PR.
