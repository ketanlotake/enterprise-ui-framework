# Repository development rules

## Architecture goals and simplicity
Follow [Phase 0 system design methodology](docs/system-design-methodology.md) for initial architecture and material new capabilities. Establish business facts, authoritative ownership, lifecycle, integrity and persistence semantics before selecting database technology or designing detailed application layers. Review workload, security, failure modes and changeability before committing to design; record assumptions and evidence. Do not treat the demo as an approved production data model.

Read [the five-year architecture charter](docs/architecture-charter.md) before proposing or implementing changes. Prefer the smallest safe code-first solution using existing React/Next.js/TypeScript APIs. Routine add/modify/delete should touch only necessary business files, not platform code; measure authored production file fan-out separately from tests/docs/generated artifacts. Do not introduce generic abstractions without demonstrated repeated use or mandatory safety rationale. Keep runtime, security, authorization, error handling, accessibility and production performance intact. Follow the charter's changeability, onboarding and production acceptance criteria; provisional SLOs require owner approval and measurements. Any simplification needs regression evidence. No production release implied by green demo CI.

## Version and release
This repository is in unreleased V1 development. Keep npm and OpenAPI at 1.0.0-dev, Maven at 1.0.0-SNAPSHOT and catalogue schema label at v1. Normal commits do not bump versions. No version-labelled architecture generations, release branches, tags or publishing until explicitly authorized by the owner. After approval use coordinated SemVer releases and immutable commit/artifact identities; see docs/development-workflow.md.

## Branching and commits
Main is the only permanent integration branch. Multi-team work uses short-lived task branches from current main, named <type>/<scope>/<work-item-or-task-slug>. Open a PR to main, run required checks, obtain appropriate owner review, then squash merge with a Conventional Commit title. Do not force-push or rewrite shared history. Do not commit directly to main once team protection is enabled; the repository owner may bootstrap governance before protection is configured. Delete merged task branches. Never delete unmerged work without explicit approval. No permanent develop/team/tenant/product branches.
Release branches release/<major>.<minor> are created only from an approved main commit when a release train needs stabilization. Fix release issues on main first when practical, then cherry-pick through a reviewed fix branch targeting release. Urgent production hotfixes branch from the supported release line or exact deployed tag, then are forward-ported to main and affected supported lines. Never merge a release branch wholesale back into main.

## Review and validation
Use appropriate platform, development, backend and contract reviewers. The current CODEOWNERS owner is an interim fallback; replace with real team handles after team setup. Run version guard, layout checks, lint, typecheck, relevant tests and builds; full CI is required before merge. Do not claim pending or failed CI passed. Preserve framework/workspace ownership and authoritative server validation. Read docs/development-workflow.md for release gates, branch settings and commit conventions.

## Documentation
Read [the documentation hub](docs/README.md) before work. Update impacted specifications, component IDs, API/configuration references and current status in the same PR. Record material changes and decisions in the change journal and ADR register; include actual verification evidence and unresolved assumptions. New screens require a numbered specification. Explain any no-documentation-impact decision in the PR. Run pnpm verify:docs; structural checks do not prove factual completeness. See docs/documentation-policy.md.

## Screen templates
Business screen base templates belong to workspace/screen-templates, not framework. Platform provides generic primitives (including application-independent layout, frame, action bar and display components) and scope resolution only. Business template IDs, slot contracts, scoped context and registry remain workspace-owned. Template configuration is tenant/sub-tenant/product-aware. Preserve all mandatory input and action slots; layout changes never change permissions or validation. See docs/screen-templates.md and ADR-005. Register and test new template IDs, and update documentation in the same PR.

## Typed configuration
Author screen-specific template, component and structural patches in the owning screen metadata under `workspace/screens/metadata`. Keep tenant/product metadata focused on identity, hierarchy, eligibility, policy and capabilities. Use local identity descriptors, small explicit workflow/route references, and shared component descriptors where reused. Do not introduce generated global registries, runtime directory scanning, or application configuration JSON. Retain the existing minimal scope index and authoritative backend policy export. Run pnpm compile:config; commit generated identity TypeScript and Java properties only when changed. Verify config parity, typecheck, client boundaries and scoped tests. See docs/screen-owned-configuration.md and ADR-012.

## First-render performance
Use production build for browser performance verification. Preserve tenant authorization and parent form state; do not preload all scopes, cache user-specific metadata globally, or claim latency improvements without comparative measurements. See docs/first-render-performance.md. Run pnpm test:perf after pnpm build and backend startup.

## Screen composition
Prefer shared React components, typed presentation properties, paired common-panel extensions, and optional paired product design input/review. Inherit standard A101–A103; never manually declare a default product screen registry or operations. Keep exceptional structural overrides only for demonstrated need, validate through the compiler, and protect required inputs/actions/authorization. Bind executable UI in the owning lazy host. Declare exact product allowedTenants where needed; verify selector, server and backend scope support plus user authorization. See docs/screen-composition.md and ADR-010.

## Generic boundaries
Framework and generic shared utilities must not embed product, tenant, screen or business-field IDs. Supply identity and behavior via typed registration or explicit caller inputs. Workspace screen/business workflow definitions, product registrations, API schemas and isolated demo/test fixtures may name their own business concepts. `pnpm verify:layout` guards platform import direction and known business literals in framework and selected shared runtime modules; review new shared logic for semantic coupling too.

## Screen entry and navigation
Every numbered screen declares START through defineScreen and renders through ScreenRuntime; use noInitialization explicitly for prepared inputs. START is read-only, replay-safe, and respects scope/cancellation. Keep ordinary component API operations in hooks/services; useScreenActions is optional for coordination, not an action registry. Business workflows alone choose screen destinations from typed outcomes. Preserve validated snapshots, receipt guards, lazy preload and authoritative backend checks. See docs/screen-actions.md and ADR-011.

## Conditional screen flow
Use typed screen outcomes and pure ordered guards in the owning workflow. Conditional screen presentation is optional, local executable TypeScript; evaluate after START or from live component query/form facts. Never store user-specific presentation in a shared configuration cache, import server metadata into the client, or bypass business validation/authorization through UI patches. Use explicit optional-visibility IDs and allowlisted UI properties. Do not register arbitrary component APIs or introduce a rule DSL. See docs/conditional-screen-flow.md and ADR-013.

## Cleanup baseline
Use the single `#workspace/screen-identities` assembly rather than identity forwarding modules. Do not restore full-scope configuration aggregation: component resolution requires a screen ID; compiler validation must cover all authored overrides and preserve existing backend export parity. Keep local interaction state in React unless a demonstrated shared-state requirement warrants a store. Preserve active tests, security boundaries and intentionally documented reusable contracts. See docs/cleanup-audit.md.

## Source readability
Keep concise Input / Flow / Output comments at authored source entry points; for longer modules mark meaningful execution stages near the code. Distinguish module declarations, React render, START and user-triggered callbacks. Explain actual inputs, outputs and failure paths rather than duplicating syntax. Preserve directives, import order, hook order, side effects, public contracts and generated outputs during readability-only changes. See [source reading convention](docs/source-reading-convention.md).
