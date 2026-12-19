# Repository cleanup audit

Historical audit of the cleanup in PR #12, against baseline main commit 77336f8 (merged PR #11). Current runtime behavior is described in [architecture](architecture.md); check the exact PR revision for CI evidence.

## Scope and evidence

Inventory reviewed: framework packages, five screens, application workflow, screen metadata, templates/design system, product hosts, tenant hierarchy, portal routes and BFF, service contracts, Spring Boot sources, tools, tests, package configuration and documentation. Targeted reference scans across TypeScript/JavaScript sources and configuration identified the following removable code. This is not an exhaustive language-server dead-code analysis or dependency vulnerability scan. Existing supported business functions, demo scopes, explicit reusable template alternatives, mandatory START, conditional presentation, workflow guards, access control and backend validation remain.

## Removed or simplified

| Item | Reason and replacement |
| --- | --- |
| Full-scope configurationLayers and global component/template/composition indexes | Left over from the pre-screen-local implementation. Runtime and compiler now share screen-local indexes. No optional whole-scope presentation API. |
| Tenant/product presentation compatibility contract aliases | Not used after relocation to screen descriptors. Keep real policy and generic screen contracts. |
| Screen catalogue and screen-ids forwarding modules | Direct import from the single identity assembly. |
| Unused product coverage type, composition settings type and redundant barrel exports | No consumers; retain executable product and composition checks. |
| Zustand, UI context and store wrapper | Only one menu toggle consumed the store. React state now owns it; QueryClient remains per workspace. |
| Unused MSW handlers fixture | No import; active API tests use their own explicit handlers. MSW remains a test dependency. |

## Verification

Keep all existing regression intent. Replace full-index comparison with independently assembled unindexed local descriptor parity across all current scopes. Assert screen isolation and unknown-screen rejection. Build validation still checks identities, duplicate override scope, component identifiers, product applicability, templates, composition and policies. Existing generated scope-index.ts and backend configuration.properties must remain byte-identical (verify:config). No new dependency, generated file or application feature. CI must pass lint, typecheck, core/component tests, production and Storybook builds, backend tests, E2E and performance tests before merge. No local full build or performance measurements claimed.

## Retain deliberately

- Screen START, cancellation, lazy module preloading and typed outcomes.
- Scoped static caches and per-workspace query lifetime.
- Registered template variants and supported composition operations.
- Security checks, request correlation, bounded body reads and backend admission control.
- Existing demo users and tenant fixtures, because they exercise isolation and hierarchy; replace only with approved production identity/data migration.
- Product extension contracts with actual implementations or regression coverage.

## Historical recommendations (not part of cleanup)

1. Reproducible dependency resolution: commit a pnpm lockfile, frozen installs, dependency and secret scans, update policy. Existing CI currently installs without a frozen lockfile.
2. Authoritative backend business model: validate full product applicability and required Life design on the backend, reconcile frontend and backend validation, define persisted application/receipt model, idempotency and uncertain-write recovery. Current Java demo creates customer rows in memory and is not a production policy transaction.
3. Contract ownership: one OpenAPI transport contract and verified frontend/backend type/schema parity, stable error codes and request correlation. Do not make UI metadata the sole backend business rule source.
4. Production identity and security: OIDC/SSO, entitlement validation, session/CSRF policy, tenant data isolation, secret management, audit logging. Demo HMAC sessions and shared secret are not a production trust model.
5. Standard developer quality gates: consistent formatting, staged lint/unused-export checks with reviewed allowlist, coverage by critical behavior, accessibility and visual regression, fixture ownership, test data builders; expand only as justified.
6. Operational readiness: structured redacted logs, trace propagation, metrics, health/readiness, timeout/cancellation and SLO verification. Explicitly handle errors and uncertain mutations; no blanket write retries.
7. Delivery and UI growth: i18n beyond menu strings, reusable accessible field/loading/error conventions, screen scaffolding with minimal references, scenario-based performance budgets, review ownership. Introduce additional workflow abstractions only for demonstrated multiple journeys.

The cleanup roadmap's Phase 2 engineering standards are tracked in [future scope](future-scope.md), with priorities and acceptance criteria. They remain deferred; no standards implementation is part of this cleanup.
