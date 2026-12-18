# 06 — Engineering governance and quality

**Audience:** platform team, engineering leads, QA, DevOps and reviewers.  
**Owner:** platform engineering and repository maintainers.

## Governance reading path

| Need | Authoritative reference |
| --- | --- |
| Engineering principles and review checklist | [Coding standards](#coding-standards) below |
| Branching, naming, CI and releases | [Development workflow](#development-workflow) below |
| Documentation changes and definition of done | [Documentation policy](#documentation-policy) below |
| Read-only UI-first architecture review | [Architecture governance agent](reference/architecture-governance.md) |
| Design goals and methodological evidence | [Design foundations](reference/design-foundations.md) (proposed acceptance goals are not measured results) |
| Performance verification | [Performance reference](reference/performance.md) |
| Evidence and audit history | [Change journal](evidence/change-journal.md), [audits](evidence/audits.md), [verification](../VERIFICATION.md) |

Maintain UI-first review, explicit request boundaries, authorization and committed navigation safety. Do not weaken CI or assert measured production improvements without exact-revision evidence.

The primary documentation set is audience-oriented; the decision register and master TODO list remain the single authoritative history and backlog. Technical details belong in focused references, not duplicated across presentation, capability and design chapters.


## Detailed chapters

- [Architecture principles and coding standards](#coding-standards)
- [V1 development, multi-team integration and release workflow](#development-workflow)
- [Documentation maintenance policy](#documentation-policy)

<a name="coding-standards"></a>

## Architecture principles and coding standards

The framework is a configuration-driven modular enterprise UI with stateless request-scoped server execution. These rules apply to both framework and workspace code. Industry principles inform design; ADRs record project-specific choices. They are not claims of formal standards certification. See [ADR-015](decisions/ADR-015.md) and [architecture charter](reference/design-foundations.md#architecture-charter).

<a name="coding-standards--1-industry-established-engineering-principles"></a>

### 1. Industry-established engineering principles

| Principle | Application and review criteria |
| --- | --- |
| KISS (Keep It Simple) | Prefer the smallest solution meeting real requirements; remove unnecessary layers and forwarding wrappers. |
| YAGNI (You Aren't Gonna Need It) | Add abstractions for demonstrated requirements or mandatory safety, not hypothetical future features. |
| DRY (Don't Repeat Yourself) | Centralize authoritative knowledge and genuinely common behavior. Do not couple unrelated features solely to remove similar code. |
| Single Responsibility (SOLID S) | A module has a coherent responsibility and reason to change. Separate screen rendering, workflow decisions, access and transport. |
| Open/Closed (SOLID O) | Extend common behavior through existing typed composition and sparse overrides; modify core logic when its actual contract changes. |
| Liskov Substitution (SOLID L) | Substitutable adapters and implementations preserve contracts, error behavior and invariants; verify through contract tests. |
| Interface Segregation (SOLID I) | Keep dependency contracts focused on operations consumers actually need. |
| Dependency Inversion (SOLID D) | Business logic depends on suitable abstractions at external I/O boundaries; assemble concrete adapters at the application boundary. |
| Separation of Concerns | Keep presentation, orchestration, business rules, security and infrastructure responsibilities distinct. Group related helpers rather than splitting arbitrarily. |
| High cohesion / low coupling | Keep related behavior together, minimize cross-module knowledge and avoid cycles and unrelated dependency fan-out. |
| Composition over Inheritance | Assemble screens and product variations from components and behavior; avoid deep inheritance trees. |
| Explicit dependencies and context | Pass required input, dependencies and verified request context explicitly; avoid hidden global business state or service locators. |
| Immutability and encapsulation | Protect static definitions and shared contracts; local mutation is acceptable within clear ownership. TypeScript readonly alone is not runtime enforcement. |
| Deterministic logic | Configuration, validation and workflow transitions should produce equivalent results for equivalent inputs; isolate time, randomness and I/O where useful. Functions and classes are both acceptable; neither style is mandatory. |
| Convention over Configuration | Provide sensible shared defaults and specify actual tenant, product and screen differences only. |
| Stateless processes | No request affinity or retained request-specific state in server services; independently authorize every protected request. |
| Measure Before Optimizing | Profile actual workloads, locate bottlenecks, change the smallest relevant part and measure again. No-cache policy remains binding. |
| Security and privacy by design | Least privilege, deny by default, defense in depth, validated boundaries, safe errors, minimized data and no sensitive logs. |
| Fail fast and resilience | Reject invalid inputs at boundaries; bound requests and I/O, handle failures and cancellation, and never automatically retry non-idempotent writes. |
| Testability and observability | Test behavior and contracts, include isolation and failure tests, correlate structured logs and measure latency, CPU and memory. |
| Accessibility and progressive enhancement | Follow applicable WCAG accessibility requirements, semantic controls, keyboard/focus behavior and responsive layouts; verify with tests and manual review. |
| Continuous integration and evolutionary design | Small reviewable changes, automated regression gates, backward-compatible contracts where required, and ADRs for material decisions. |

<a name="coding-standards--2-selected-architectural-patterns"></a>

### 2. Selected architectural patterns

| Pattern | Scope and fit |
| --- | --- |
| Modular monolith / layered ownership | Framework provides reusable platform mechanisms; workspace owns business rules. |
| Component-based UI | React screens compose reusable fields, panels, templates and product behavior. |
| Configuration-driven architecture | Immutable typed definitions and sparse scope inheritance; no generated full combination matrix. |
| Workflow-oriented architecture | Screen actions emit typed outcomes; the owning workflow decides navigation. |
| Stateless request-scoped execution | Independent trusted server and backend contexts; mounted browser journey state has a separate lifecycle. |
| Dependency injection / ports and adapters | Native constructor, factory or parameter injection at infrastructure boundaries; avoid unnecessary interfaces for simple local logic. |
| Functional core / imperative shell | Useful for deterministic logic and isolating I/O; not a mandated programming paradigm or class restriction. |

These choices align with useful Clean Architecture, Hexagonal Architecture and Twelve-Factor principles. Do not force their complete folder structures, introduce distributed services, or invent layers merely to match a named pattern.

<a name="coding-standards--3-project-specific-decisions-mandatory"></a>

### 3. Project-specific decisions (mandatory)

| ID | Rule |
| --- | --- |
| P01 | No application-managed runtime caches of resolved configuration, policy, variants or completed business responses. Immutable static indexes, normal module loading, static assets and bounded infrastructure are not business caches. |
| P02 | No application use of browser localStorage or sessionStorage for business data, request context, credentials or drafts; use mounted screen/journey state and authoritative backend persistence where required. |
| P03 | Functions, classes and factory-created services are equally permitted; choose the simplest implementation that honors statelessness, encapsulation and testability. Prefer a module-level stateless function for pure resolution/validation/mapping; use a class or factory when it adds genuine encapsulation or injected dependencies. Do not create request-scoped service/resolver wrappers merely to pass context. |
| P04 | Native TypeScript dependency injection; no external DI container or new generic execution layer without an approved ADR. |
| P05 | Explicit verified server context; AsyncLocalStorage for infrastructure correlation rather than hidden business dependencies. Never trust browser authorization. |
| P06 | Workspace depends on framework, never reverse. Server-only definitions must not enter browser bundles. |
| P07 | Screen-owned TypeScript configuration, sparse typed overrides, local numbered identities starting A101; no giant generated scope registry or application configuration JSON. |
| P08 | Every numbered screen declares START; actions emit outcomes; workflow chooses destinations. No empty files merely for convention. |
| P09 | Main-company chrome and effective tenant branding via shared semantic tokens. |
| P10 | Preserve independent route authorization, authoritative backend validation, no-store protected requests and distinct server, backend and browser lifecycles. |
| P11 | No unnecessary network calls or retained request references; cancel obsolete reads, release resources on completion/failure and maintain safe write semantics. |
| P12 | Strict TypeScript, formatting, lint, dependency direction, configuration parity, concurrency and end-to-end regression checks; document material decisions in ADRs. |

<a name="coding-standards--4-implementation-and-review-checklist"></a>

### 4. Implementation and review checklist

- Is the change required, coherent and owned by the correct module?
- Are inputs, outputs, dependencies and failure behavior clear?
- Are tenant, product and user authorization independent of browser state?
- Is shared state immutable or explicitly bounded infrastructure, with no business cache or browser persistence?
- Are contracts substitutable, accessibility preserved and tests appropriate?
- Is any performance claim supported by comparative measurements?
- Are current documentation, ADR and change journal updated when impacted?

Prepare authored data-only rules once at module initialization and reuse frozen nested references; never remove defensive user-data snapshots or authorization. Synchronous configuration merging still consumes event-loop CPU. No cache is an owner requirement, not a claim of improved latency. Keep independent access checks and measure duplicate reads before redesigning route ownership. Existing code need not be rewritten merely to use a different programming paradigm.

<a name="coding-standards--5-additional-engineering-principles-and-acceptance-gates"></a>

### 5. Additional engineering principles and acceptance gates

| Principle | Required implementation or evidence |
| --- | --- |
| Information hiding / Law of Demeter | Use supported entry points and narrow contracts; no unnecessary knowledge of internal structures. |
| Design by Contract | Validate untrusted inputs and upstream outputs; document preconditions, postconditions, invariants and error semantics; test adapter substitution. |
| Single Source of Truth | Authored catalogue owns policy; screen metadata owns presentation; workflow owns draft/review; backend owns committed records. Verify generated export parity. |
| Explicit state ownership | Identify owner, mutation authority, lifetime and cleanup for each stateful resource. |
| Idempotency and integrity | Production writes require durable atomic operation identity, scope binding, payload consistency and reconciliation; never substitute an in-memory key map. |
| Compatibility | Review OpenAPI and validation changes for compatibility; require explicit migration and deployment strategy for breaking changes. |
| Fault isolation and graceful degradation | Bound concurrency, timeout and input size; isolate noncritical failures, test recovery and preserve authoritative write semantics. |
| Reproducibility and supply chain | Commit reviewed dependency lockfiles; frozen install, dependency and secret scanning, pinned build environments and remediation ownership. |
| Architecture fitness functions | Enforce dependency direction, client/server separation, no browser storage, no business cache and scoped invariants in CI where mechanically verifiable. |

Production identity, data integrity, persistence, retention, audit, compatibility and operational acceptance require approved contracts and measured evidence; do not mark them complete merely because a principle is documented.

<a name="coding-standards--authorized-route-implementation-rule"></a>

### Authorized route implementation rule
Every protected page must independently authorize access before constructing its browser view. Use the shared server-only access resolver and explicit browser-context projection; route pages own the workspace provider through TenantProductLayout. Do not add a second authorization-only parent layout or a request-result cache. Protected APIs still authorize every request. Reuse the already resolved policy for application branding. Keep request/response and screen contracts narrow and validate upstream responses with safe errors. See ADR-016.

Name React components by their rendered or orchestration responsibility, not their containing folder. For example, `TenantProductLayout` resolves scoped branding, `TenantApplicationShell` supplies providers and navigation, and `ApplicationWorkflowEntry` selects the product workflow. Route default exports use meaningful page names. Distinguish authorized server context from projected browser context. Keep actual domain vocabulary and stable route, schema and event identifiers unchanged.

---

<a name="development-workflow"></a>

## V1 development, multi-team integration and release workflow

Status: unreleased initial development. Requirements and public contracts are not frozen.

| Item | Fixed development value |
| --- | --- |
| Product/framework generation | V1 |
| npm workspace | 1.0.0-dev |
| Maven project | 1.0.0-SNAPSHOT |
| OpenAPI info.version | 1.0.0-dev |
| HTTP API namespace | /api/v1 |
| Catalogue schema label | v1 |

Ordinary features, fixes, refactors and configuration edits never bump these values. Git SHA identifies the code; CI run IDs identify build attempts; use immutable artifact digests for deployment. The static catalogue cache is rebuilt on deployment. A future dynamic configuration service needs its own revision/hash. Dependency versions and the OpenAPI specification version are independent.

<a name="development-workflow--branch-model-trunk-based-with-release-stabilization"></a>

### Branch model: trunk-based with release stabilization

| Branch | Source | Merge target | Purpose |
| --- | --- | --- | --- |
| main | — | — | Only permanent integration branch |
| feature/<scope>/<task> | main | main | New functionality |
| fix/<scope>/<task> | main | main | Normal fixes |
| refactor/<scope>/<task> | main | main | Internal improvements |
| docs, test, perf, chore, ci, build/<scope>/<task> | main | main | Focused work |
| release/<major>.<minor> | Approved main SHA | No wholesale merge | Approved release line and stabilization |
| fix/<scope>/<task> | release line | Same release line | Reviewed backport |
| hotfix/<scope>/<task> | Supported release line or deployed tag | Release line, then forward-port | Emergency production repair |

Examples: feature/platform/PLAT-101-config-resolver, feature/life/LIFE-205-premium-form, fix/backend/INS-301-validation. Branch scope uses lowercase letters, digits and hyphens; task names may also use uppercase letters. Keep branches small and integrate frequently; use an approved disabled-by-default feature flag or incremental compatible changes for unfinished work. Do not use branches for tenants, products, teams or environments. No permanent develop branch.

<a name="development-workflow--everyday-multi-team-development"></a>

### Everyday multi-team development
1. Sync main, create a task branch, and commit one coherent change at a time.
2. Open a PR early (draft if incomplete). Use a Conventional Commit PR title; the squash commit inherits it.
3. Obtain review from the owning team(s), resolve discussions, and pass CI. For cross-boundary changes get both owners; contract changes need frontend and backend agreement. Use small PRs and a merge queue if the repository plan supports it; otherwise require an up-to-date branch and rerun CI.
4. Squash merge to main (mandatory for every task/feature PR; one commit per PR, never merge-commit or rebase merge) and delete the task branch. Do not force-push shared history. Revert a bad merged commit with a reviewed revert PR.
5. Main can deploy to development/integration using immutable commit-based builds. No production release is implied.

Before requesting merge, inspect the architecture governance audit and request independent semantic review for material design or customization changes. See [Architecture Governance Agent](reference/architecture-governance.md#architecture-governance). Audit evidence complements, never replaces, existing CI and owner review.

<a name="development-workflow--ownership"></a>

### Ownership
Platform: framework/**. Application development: workspace/screens, workspace/products, workspace/shell, workspace/tenants and portal. Backend: workspace/backend. API contracts: workspace/contracts and workspace/services/data-access require both sides. Release engineering: .github/workflows and tools. QA owns acceptance coverage with feature teams. Actual team handles are not supplied; CODEOWNERS uses the repository owner as a temporary fallback. Replace it with verified accounts/teams and configure required reviews before enforcing team-specific signoff. A CODEOWNERS line with two owners means either can satisfy GitHub's code-owner review, not both; enforce cross-team approval separately where required.

<a name="development-workflow--commit-conventions"></a>

### Commit conventions
Use type(scope): imperative summary; scopes describe affected modules or stable screen IDs, not versions. Examples:
- feat(life): add premium design fields
- feat(config): support sub-tenant field overrides
- fix(validation): reject invalid currency combinations
- refactor(framework): isolate screen configuration resolver
- test(config): cover parent and child inheritance
- docs(architecture): clarify workspace ownership
- chore(repo): maintain unreleased v1 baseline
- ci(verify): add version guard
Add issue reference, rationale, compatibility and test evidence in PR/commit body. Reverts use revert(scope): undo change. No automatic version bump from a commit type. Existing shared commit IDs are immutable; see commit-history.md for normalized milestone descriptions.

<a name="development-workflow--release-train-only-after-owner-approves"></a>

### Release train (only after owner approves)
No release branch is created during current V1 discovery. When requirements and contracts are approved and the release is scheduled:
1. Select a green main commit; create release/1.0 from that SHA for the first release. Restrict release scope to approved stabilization work, no new features.
2. Through a release PR, intentionally coordinate version metadata and version guard for 1.0.0; keep unreleased main metadata unchanged until explicitly approved for the next development cycle. Test frontend/backend compatibility, database migration and rollback plan when available, and all tenant/product smoke scenarios.
3. CI builds the candidate from an exact release commit. Record commit SHA, artifact/image digests, config revision, dependencies/lockfile and acceptance evidence. Deploy the same immutable artifacts through integration, QA/UAT, staging and production; environment settings are external. No rebuild between promotions.
4. QA/product owner/release owner approve the candidate and production change. Create annotated v1.0.0 tag pointing to the approved commit, publish release notes, and promote the approved artifacts. Subsequent patch releases use v1.0.1 etc. Keep release/1.0 only while it needs maintenance; remove after end of support.
5. For a fix, prefer main first and cherry-pick to a fix branch from release/1.0 with a reviewed PR. For emergency production work, hotfix from the deployed tag or current supported branch; ensure the release line contains no unrelated unreleased work before promoting. Forward-port the fix to main with a separate PR. Never merge the entire release line into main, and do not backport version-only changes.
6. Roll back by redeploying the prior approved immutable artifact with compatible configuration/data; use revert/fix commits for source changes. No production deployment automation or registry is configured in this demo.

After first release, patch = compatible fixes, minor = compatible new features, major = breaking public contract changes. Release branches and tags are release-owner decisions, not automatic commit effects.

<a name="development-workflow--github-settings-to-activate-repository-admin"></a>

### GitHub settings to activate (repository admin)
The connector cannot configure rulesets, branch deletion or GitHub team membership. In Settings > General enable squash merging (use PR title and description as default commit message), disable merge/rebase merge for normal PRs, and enable automatically delete head branches. In Settings > Rules > Rulesets protect main and release/*: require PR, at least one approving review, code-owner review, dismiss stale approvals, resolve conversations, require CI / verify and PR policy / check, block force pushes and deletion. Require current target or merge queue where supported; enable merge queue only with the merge_group CI and PR policy triggers. Restrict release branch creation and release tags to authorized release maintainers using rulesets where available. Configure real team handles, reviewer access, GitHub environments with approvals and registry credentials before any production pipeline. CODEOWNERS and workflows alone are not branch protection.

<a name="development-workflow--existing-branch-cleanup"></a>

### Existing branch cleanup
Both historical feature branches were verified fully merged. From an authenticated clone, verify again and remove:
```sh
git fetch origin --prune
git branch -r --merged origin/main
git push origin --delete feature/hierarchical-component-config feature/life-product-layout
git fetch origin --prune
```
Never delete unmerged work.

<a name="development-workflow--reproducible-dependencies"></a>

### Reproducible dependencies

Use the committed pnpm-lock.yaml with the packageManager version in package.json and Node 22 (>=22.16). Both CI and the architecture audit install with pnpm install --frozen-lockfile. Local onboarding uses the same command. Dependency updates intentionally regenerate the lockfile with the pinned pnpm version, review manifest/lockfile changes and provenance, then pass frozen CI. Do not delete the lockfile or use floating installation to repair a failing pipeline. The initial lockfile was generated by GitHub Actions run 49149451944 from the unchanged manifests (SHA-256 b281097a67e19fa2540cf8dd0375a8b0806d1fb76cde1cc5e68cc4fc0f0914dc). A lockfile does not replace vulnerability/license review, pinned runner images or production deployment approval.

<a name="development-workflow--semantic-naming-conventions"></a>

### Semantic naming conventions

Names describe the value or effect, not just its type or location. Use camelCase for functions, properties, and local values; PascalCase for React components, classes, and types; and uppercase snake case for stable action/event identifiers. Boolean state should communicate a predicate or intention (for example, `showValidationErrors`, `isLatestRead`). Use verbs for operations (`resolveActiveScreen`, `togglePanel`, `validateAndContinue`) and nouns for data (`configurationLayers`, `componentIds`, `customers`). Keep established short names such as `id`, `props`, and small mathematical indices when unambiguous. Avoid renaming protocol keys, persisted values, route parameters, or generated code for cosmetic consistency. A semantic rename must update its callers, configuration references, tests, and relevant documentation together. Formatting and the existing architecture/CI checks remain mandatory; do not add redundant wrappers solely to rename an implementation.

---

<a name="documentation-policy"></a>

## Documentation maintenance policy

The [documentation hub](README.md) defines the seven primary audience-focused documents. Preserve unique technical detail in the consolidated references, screen/product specifications and historical evidence. Keep the [existing decision register](decisions/README.md) and [master TODO list](future-scope.md) authoritative and always accessible. Do not create a second decision register or backlog. Distinguish current, proposed and historical claims; link shared content rather than copying it. At each material change, update the current capability/design document and the owning technical reference only where their content is affected.

Every task must leave the repository documentation consistent with its implementation. Keep one V1 baseline; Git commits identify revisions. Do not invent release versions, approved rules, screenshots or test results.

<a name="documentation-policy--structure-and-writing-rules"></a>

### Structure and writing rules

- Maintain one current reference per topic; link to it instead of duplicating long explanations. Separate design proposals, future scope, historical decisions and verification from current behavior.
- Technical guides must identify purpose, exact file paths, functions, concrete inputs/outputs and error behavior. Label schematic examples and screenshots accurately.
- Use consistent screen specifications for business fields/actions, developer guides for edit recipes and architecture references for boundaries.
- Replace obsolete instructions in place; do not append contradictory 'current' sections. Preserve decisions and evidence in Git history and ADRs.

<a name="documentation-policy--definition-of-done"></a>

### Definition of done
- Update the affected screen, component, product, tenant, API or architecture reference in the same PR. If documentation is genuinely unaffected, explain why in the PR.
- Record meaningful design decisions in an ADR: context, options, decision, rationale, consequences, status and superseding decision if applicable.
- Add a dated change-journal entry for material changes, covering scope, affected references, assumptions, remaining work and verification. Link PR/commit and test evidence when available. Do not manually predict the commit's own SHA.
- Update the project status when closing or discovering an open issue. Mark proposed, implemented, verified, blocked and approved separately.
- For each new screen, allocate a stable A-number, add the screen specification and index link. Include purpose, permissions, inputs/outputs, states, validations, tenant/product overrides, API interactions, error handling, tests and design assets or references. Do not claim a mockup is an actual screenshot.
- For each new configurable component, document stable ID, supported properties, default, scope resolution, protected behavior and example.
- When adding a product or tenant, record the files changed, inherited rules, explicit overrides and test matrix. Never include real customer information, credentials or secrets.
- Record actual verification results and exact CI run or commit; list tests not run. Documentation is not a substitute for automated tests.
- Review documentation together with code under the ownership rules. Keep documentation links relative inside the repository. Preserve historical evidence; correct obsolete guidance in current-state docs instead of rewriting shared Git history.

<a name="documentation-policy--templates"></a>

### Templates
- [Screen specification](screens/template.md)
- [Architecture decision](decisions/template.md)

Run `pnpm verify:docs` to check required documentation, local Markdown file links throughout the documentation set, and coverage of individual ADRs and screen specifications by their indexes. This is a structural check only; reviewers remain responsible for factual accuracy and completeness.
