# Future scope — Engineering standards (cleanup roadmap Phase 2)

Status: **Deferred / not implemented**. Recorded following the repository cleanup in PR #12. No implementation or release commitment is implied. This Phase 2 is from the cleanup improvement roadmap, not the separate system-design methodology phase for persistence and physical schema.

## Objective

Establish consistent, low-friction engineering standards before scaling to more screens, products, tenants and development teams. Extend the existing Next.js, TypeScript, Nx, Spring Boot and CI baseline rather than introducing new architecture or unnecessary tooling.

| ID | Future improvement | Priority | Acceptance criteria |
| --- | --- | --- | --- |
| ENG-01 | Reproducible dependency installation | Critical | Review and commit pnpm-lock.yaml; verify frozen installs in CI and local setup; document Node/pnpm versions and dependency update procedure. |
| ENG-02 | Formatting standards | High | Agree on Prettier configuration and exclusions; establish a baseline separately from functional changes; CI checks formatting without rewriting source. |
| ENG-03 | Unused code and dependency detection | High | Evaluate Knip or equivalent; account for Next.js convention files, Nx entry points, lazy imports, stories, tests and intentional extension contracts; review false positives before enforcing checks. |
| ENG-04 | Dependency and vulnerability governance | High | Define dependency approval, update cadence, vulnerability scanning, severity-based remediation and reviewed time-limited exceptions; avoid adding libraries without demonstrated need. |
| ENG-05 | Secret scanning | High | Scan changes and CI for exposed credentials; document secret handling, remediation and demo-fixture exceptions; no real secrets committed. |
| ENG-06 | Naming and source organization | High | Document consistent conventions for files, React components, hooks, services, types, screen identifiers, tests and module exports; preserve workspace/framework ownership. |
| ENG-07 | Type safety and lint enforcement | High | Preserve TypeScript strict mode and existing Nx/ESLint gates; review unused variables, unsafe casts, hook rules and import conventions; introduce new rules incrementally with a justified exception policy. |
| ENG-08 | Dependency boundaries and cycles | High | Strengthen existing Nx module-boundary and client/server dependency checks where gaps are demonstrated; prevent circular dependencies and framework imports of business modules. |
| ENG-09 | Testing and coverage standards | Medium | Define critical-path coverage expectations for workflows, validation, tenant isolation, START and dynamic presentation; establish reporting and appropriate thresholds from a measured baseline, not arbitrary 100% coverage. |
| ENG-10 | Test fixture and review conventions | Medium | Document fixture ownership, test data builders where useful, deterministic tests, review checklist and evidence requirements; retain meaningful regression, E2E and performance tests. |

## Implementation approach (future)

1. Confirm baseline and ownership; identify existing checks and avoid duplicating them.
2. Prioritize reproducible installs, dependency governance and secret scanning.
3. Agree formatting, naming and lint conventions; make mechanical changes in isolated PRs.
4. Pilot unused-code and boundary checks with reviewed exceptions before making them required.
5. Introduce critical-path coverage reporting and test/review conventions.
6. Verify developer workflow, CI, production build, E2E and performance before adoption.

## Guardrails

- No new runtime functionality, global registries, rule engines or speculative abstractions as part of this standards phase.
- Keep platform standards generic; business requirements belong to the workspace.
- Do not remove legitimate code merely because static analysis reports it unused.
- Tool selections, thresholds, exceptions and rollout sequencing require review; this document is a backlog, not authorization to implement.
- Other proposed work (error/API contracts, observability, accessibility/visual regression, localization, production identity and transaction persistence) remains in the [cleanup audit](cleanup-audit.md) and [project status](project-status.md).

Update this page when a future standards PR is approved or merged. Until then all ENG items remain deferred.

## Architecture compliance follow-up (ADR-015)

Current implementation adds a browser-storage lint restriction, immutable static index copies and regression coverage. Existing request isolation, admission, config parity and boundary tests remain in place. The following are not implemented by this change: production SSO/revocation, durable application persistence and idempotency, approved retention/audit requirements, automated API compatibility, repository-wide secret and vulnerability scanning, frozen lockfile adoption, measured coverage thresholds, deployment-wide admission, production observability and accessibility certification. Each requires its own reviewed acceptance evidence. Existing formatting is already configured; ENG-02 is ongoing enforcement rather than a missing formatter.
