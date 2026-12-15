# V1 development, multi-team integration and release workflow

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

## Branch model: trunk-based with release stabilization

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

## Everyday multi-team development
1. Sync main, create a task branch, and commit one coherent change at a time.
2. Open a PR early (draft if incomplete). Use a Conventional Commit PR title; the squash commit inherits it.
3. Obtain review from the owning team(s), resolve discussions, and pass CI. For cross-boundary changes get both owners; contract changes need frontend and backend agreement. Use small PRs and a merge queue if the repository plan supports it; otherwise require an up-to-date branch and rerun CI.
4. Squash merge to main (mandatory for every task/feature PR; one commit per PR, never merge-commit or rebase merge) and delete the task branch. Do not force-push shared history. Revert a bad merged commit with a reviewed revert PR.
5. Main can deploy to development/integration using immutable commit-based builds. No production release is implied.

Before requesting merge, inspect the architecture governance audit and request independent semantic review for material design or customization changes. See [Architecture Governance Agent](architecture-governance.md). Audit evidence complements, never replaces, existing CI and owner review.

## Ownership
Platform: framework/**. Application development: workspace/screens, workspace/products, workspace/domains, workspace/shell, workspace/tenants and portal. Backend: workspace/backend. API contracts: workspace/contracts and workspace/services/data-access require both sides. Release engineering: .github/workflows and tools. QA owns acceptance coverage with feature teams. Actual team handles are not supplied; CODEOWNERS uses the repository owner as a temporary fallback. Replace it with verified accounts/teams and configure required reviews before enforcing team-specific signoff. A CODEOWNERS line with two owners means either can satisfy GitHub's code-owner review, not both; enforce cross-team approval separately where required.

## Commit conventions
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

## Release train (only after owner approves)
No release branch is created during current V1 discovery. When requirements and contracts are approved and the release is scheduled:
1. Select a green main commit; create release/1.0 from that SHA for the first release. Restrict release scope to approved stabilization work, no new features.
2. Through a release PR, intentionally coordinate version metadata and version guard for 1.0.0; keep unreleased main metadata unchanged until explicitly approved for the next development cycle. Test frontend/backend compatibility, database migration and rollback plan when available, and all tenant/product smoke scenarios.
3. CI builds the candidate from an exact release commit. Record commit SHA, artifact/image digests, config revision, dependencies/lockfile and acceptance evidence. Deploy the same immutable artifacts through integration, QA/UAT, staging and production; environment settings are external. No rebuild between promotions.
4. QA/product owner/release owner approve the candidate and production change. Create annotated v1.0.0 tag pointing to the approved commit, publish release notes, and promote the approved artifacts. Subsequent patch releases use v1.0.1 etc. Keep release/1.0 only while it needs maintenance; remove after end of support.
5. For a fix, prefer main first and cherry-pick to a fix branch from release/1.0 with a reviewed PR. For emergency production work, hotfix from the deployed tag or current supported branch; ensure the release line contains no unrelated unreleased work before promoting. Forward-port the fix to main with a separate PR. Never merge the entire release line into main, and do not backport version-only changes.
6. Roll back by redeploying the prior approved immutable artifact with compatible configuration/data; use revert/fix commits for source changes. No production deployment automation or registry is configured in this demo.

After first release, patch = compatible fixes, minor = compatible new features, major = breaking public contract changes. Release branches and tags are release-owner decisions, not automatic commit effects.

## GitHub settings to activate (repository admin)
The connector cannot configure rulesets, branch deletion or GitHub team membership. In Settings > General enable squash merging (use PR title and description as default commit message), disable merge/rebase merge for normal PRs, and enable automatically delete head branches. In Settings > Rules > Rulesets protect main and release/*: require PR, at least one approving review, code-owner review, dismiss stale approvals, resolve conversations, require CI / verify and PR policy / check, block force pushes and deletion. Require current target or merge queue where supported; enable merge queue only with the merge_group CI and PR policy triggers. Restrict release branch creation and release tags to authorized release maintainers using rulesets where available. Configure real team handles, reviewer access, GitHub environments with approvals and registry credentials before any production pipeline. CODEOWNERS and workflows alone are not branch protection.

## Existing branch cleanup
Both historical feature branches were verified fully merged. From an authenticated clone, verify again and remove:
```sh
git fetch origin --prune
git branch -r --merged origin/main
git push origin --delete feature/hierarchical-component-config feature/life-product-layout
git fetch origin --prune
```
Never delete unmerged work.

## Reproducible dependencies

Use the committed pnpm-lock.yaml with the packageManager version in package.json and Node 22 (>=22.16). Both CI and the architecture audit install with pnpm install --frozen-lockfile. Local onboarding uses the same command. Dependency updates intentionally regenerate the lockfile with the pinned pnpm version, review manifest/lockfile changes and provenance, then pass frozen CI. Do not delete the lockfile or use floating installation to repair a failing pipeline. The initial lockfile was generated by GitHub Actions run 49149451944 from the unchanged manifests (SHA-256 b281097a67e19fa2540cf8dd0375a8b0806d1fb76cde1cc5e68cc4fc0f0914dc). A lockfile does not replace vulnerability/license review, pinned runner images or production deployment approval.

## Semantic naming conventions

Names describe the value or effect, not just its type or location. Use camelCase for functions, properties, and local values; PascalCase for React components, classes, and types; and uppercase snake case for stable action/event identifiers. Boolean state should communicate a predicate or intention (for example, `showValidationErrors`, `isLatestRead`). Use verbs for operations (`resolveActiveScreen`, `togglePanel`, `validateAndContinue`) and nouns for data (`configurationLayers`, `componentIds`, `customers`). Keep established short names such as `id`, `props`, and small mathematical indices when unambiguous. Avoid renaming protocol keys, persisted values, route parameters, or generated code for cosmetic consistency. A semantic rename must update its callers, configuration references, tests, and relevant documentation together. Formatting and the existing architecture/CI checks remain mandatory; do not add redundant wrappers solely to rename an implementation.
