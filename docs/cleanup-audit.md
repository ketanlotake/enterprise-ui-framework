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

## 2026-12-16 — Post-revert frontend cleanup

Reviewed the restored main revision `a94f96916730ce7fb14034cb068ec2b22b7c011d` (PR #54).
All 358 tracked files were matched to their Git blob hashes before targeted frontend source,
test, documentation, import/alias and entry-point scans. The following are confirmed removals,
not a new screen configuration design.

| Removed item | Consumer evidence and retained behavior |
| --- | --- |
| CustomerSection and AddressSection | No imports, stories or tests reference these former registration field renderers. A101 now owns the descriptors in configuration.server.ts and renders them through ConfiguredFormTree in client/composition.tsx. A105 customer search remains in its owning client/composition.tsx. |
| InsuredPersonInformation and AgentInformation, including PartySections.tsx and its barrel re-export | Names appeared only in the declarations and the unused re-export. The same A101 configured form path renders insured name and agent code, including tenant label overrides. |
| PaymentSection | No consumer. The payment descriptor in A101 supplies monthly/annual options; the common configured form and confirmation path remain. |
| measureServerStageSync | No runtime, test or documentation reference to this synchronous SSR helper. Retain measureServerStage for active server composition timings and createTimings, including its tested measureSync method, for request-local timings. |
| @framework/screen-engine alias | No import or documented consumer. Preserve the active @company/screen-engine alias and the entire screen engine. |

Production/configuration footprint: five existing files touched (one deleted, four shortened),
105 net lines removed, no new source files or dependencies. Documentation changes are counted
separately. No folder was proved wholly redundant: the customer project still owns A105,
the application model still owns workflow/form contracts, and screen-local rule manifests,
tenant extensions, platform and workspace template alternatives, and documented optional
capabilities are live or intentionally supported.

Local checks after cleanup: 54 core tests and four PR-policy tests passed; compiler
validated 360 screen scopes and 72 backend policy scopes with unchanged generated artifacts.
Layout, documentation (95 index links) and version guards passed. The dependency-dependent
architecture-review test could not start locally because TypeScript is not installed; full CI
(including lint, typecheck, component, browser, security and performance checks) is required. No new ADR is required because this only removes unconsumed code and one alias,
without changing the adopted screen configuration structure, trust boundaries or API contract.
No comparative performance improvement is claimed. Backend implementation, localization,
generated configuration and dependency lockfile are untouched. Full CI and independent owner
review remain required before squash merge.

## 2026-12-18 — Repository-wide redundancy audit after component events

Baseline main: `734a2b1fb831c6878a7d1e6ae42c4fbae8fff8ce` (PR #68); 370 tracked
files, each matched against its Git blob SHA. Baseline push CI 50231730013 and
Architecture governance 50231729985 completed successfully. Review source references,
aliases, lazy module loaders, test/story entry points, build configuration and dependency
consumers; backend implementation and localization are intentionally unchanged.

| Finding (cleanup mode) | Evidence | Resolution |
| --- | --- | --- |
| Unused mounted query provider (B/G/K/L; medium, confirmed) | Only the shell and component test harness referenced the provider/client; no runtime or test invoked a query/mutation hook. A105 refresh uses the existing action controller and typed service. | Remove provider, lifecycle effect, test wrappers and the two otherwise unreferenced dependency lock entries. Retain all test assertions, mounted state, service cancellation and scope isolation. |
| Two paths for configured button actions (E/H/L; medium, confirmed) | The generic component tree and renderer accepted both inline button.action and scoped events; only the Life calculation still used inline action. | Migrate calculation to scoped onClick, remove fallback and validate all enabled buttons uniformly against the owning screen's action allowlist. Preserve unconnected disabled buttons. |
| Forwarding-only resolver / service wiring (D/L; low, confirmed) | resolveApplicationScreen forwarded to resolveActiveScreen; the private service factories were called exactly once at module assembly and route execute lambdas only forwarded arguments. | Export the implementation directly and assemble stateless typed service bindings once. Leave validation, access, correlation, no-store policy and timing wrappers intact. |
| Unconsumed implementation exports (L; low, confirmed) | RegistrationPanel, RegistrationDesign and the registration component event tables have no consumer outside their owning modules. | Keep the implementations private; no change to the active screen configuration or rendering. |

No entire tracked directory was found to be safe to delete: numbered-screen and tenant
folders are registered; shared descriptors have multiple real consumers; lazy modules,
Nx projects, templates, tooling and test fixtures have ownership or verification roles.
Do not remove these just because they are short or not mounted in the current demo.
ADR-035 records the source-level migration and superseded query-provider decision.

Verification on the candidate: 64 core tests, 4 PR-policy tests, compiler parity across
360 screen scopes and 72 backend policy scopes (both generated artifacts unchanged),
layout, documentation and version guards passed. Source scan confirms zero query-library
imports or legacy button.action references, and the lockfile removes only the two
query packages/snapshots and one root dependency specifier. Local dependency installation
was unavailable (offline registry metadata missing); dependency-dependent formatting,
config-boundary, typecheck, lint, component tests, builds, browser tests and architecture
evidence remain pending CI. No full semantic governance approval or performance
improvement is claimed; independent owner review is required.
