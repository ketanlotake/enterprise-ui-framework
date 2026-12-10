# Repository development rules

## Version
This repository is in unreleased V1 development. Do not create a V2/V3 architecture label or bump project/API/catalogue versions for ordinary work. Keep npm and OpenAPI at 1.0.0-dev, Maven at 1.0.0-SNAPSHOT and catalogue schema label at v1. Do not create release tags or publish releases without explicit owner approval. Dependency versions are independent and must not be changed just to match V1.

## Commits and branches
Use main as the integration branch. For small changes, commit directly when authorized and verify CI. For larger or risky changes, use a short-lived task branch, validate and squash merge (or fast-forward a coherent commit series), then delete the merged branch. Never force-push main or delete unmerged work without explicit owner approval. Use Conventional Commits with a meaningful scope; one coherent change per commit. Do not rewrite published history just to rename development milestones.

## Verification and boundaries
Run pnpm verify:version, pnpm verify:layout, lint, typecheck, relevant tests, and build before integration where possible. Do not describe pending or failed CI as passing. Preserve framework/workspace ownership; keep business configuration in workspace and mandatory policy enforced at the server. See docs/development-workflow.md.
