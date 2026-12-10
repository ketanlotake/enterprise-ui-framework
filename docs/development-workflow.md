# V1 development, commits and releases

Status: unreleased initial development. Requirements and public contracts are not frozen.

| Item | Fixed development value |
| --- | --- |
| Product/framework generation | V1 |
| npm workspace | 1.0.0-dev |
| Maven project | 1.0.0-SNAPSHOT |
| OpenAPI info.version | 1.0.0-dev |
| HTTP API namespace | /api/v1 |
| Catalogue schema label | v1 |

Do not bump these values for ordinary features, fixes, refactors or configuration changes. A Git SHA uniquely identifies a build; CI run IDs identify attempts. A deployment can use an immutable image tag such as git-<short-sha>. Configuration content changes ship with the code snapshot; the static resolver cache is per process and recreated on deployment. A future dynamic configuration service needs its own content revision/hash, not an application release bump. Dependency versions and OpenAPI specification version (3.0.3) are separate from product version.

## Branching
Use trunk-based development. Main is the sole long-lived branch. Small, authorized changes may be direct commits if validated; use short-lived branches for larger work and review, then squash merge or fast-forward when preserving coherent commits is valuable. Remove merged task branches after integration. Do not keep develop, release or version branches during initial development. Do not force-push shared main.

## Conventional commit examples
- feat(life): add premium design fields
- feat(config): support sub-tenant field overrides
- fix(validation): reject invalid currency combinations
- refactor(framework): isolate screen configuration resolver
- test(config): cover parent and child inheritance
- docs(architecture): clarify workspace ownership
- chore(repo): maintain unreleased v1 baseline
- ci(verify): add version guard

Use an imperative subject and one logical change. Explain why, scope and test evidence in the body where useful. Do not put version numbers in feature subjects or use a breaking-change marker as an automatic release trigger. Use git revert for a shared-history rollback.

## Release gates
Before merging, run applicable lint, typecheck, core/unit tests, layout verification, build, backend tests and E2E. CI status must be reported accurately. Main may be protected with required checks as team collaboration grows. Keep the version guard enabled until the owner explicitly approves the first release.

Only after requirements, contracts and acceptance tests are approved, intentionally change metadata to 1.0.0, create an annotated v1.0.0 tag and publish release notes. After that, adopt SemVer: patch for compatible fixes, minor for compatible features, major for breaking public contract changes. Releases can contain many commits; never increment versions on each commit. No automatic release tool is enabled now.

## Delete already merged remote feature branches
From an authenticated local clone:
```sh
git fetch origin --prune
git branch -r --merged origin/main
git push origin --delete feature/hierarchical-component-config feature/life-product-layout
git fetch origin --prune
```
Confirm the branches are merged before deletion. This does not remove their commits from main.
