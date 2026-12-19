# Routine developer changes — initial charter alignment

## Start here

Read the architecture charter and Phase 0 methodology. For ordinary existing business changes, find the owning scope or feature first; do not modify the platform to add business behavior.

| Task | Primary source to edit | Registration |
| --- | --- | --- |
| Existing tenant label, UI control, optional visibility or template | tenant.ts → presentation | None |
| Existing tenant-product override | tenant.ts → products.<product>.presentation | None |
| Tenant policy | tenant.ts → settings or products.<product> | None; regenerate backend properties when affected |
| Product-wide presentation | products/<product>/definition.ts → presentation | None |
| Product-owned business defaults, design capability or eligibility | products/<product>/definition.ts | Existing product metadata registration |
| Add fields to a common panel | Existing product host → panelExtensions with Fields and reviewRows | None for existing field contracts |
| Add distinct product design | definition.ts design:true + paired input/review in host | Only actual configurable IDs |
| New business UI | Owning screen/product React module | Register only actual new configurable IDs |
| New tenant | New tenant.ts, configuration/index.ts | One explicit identity registration |

For a tenant-product label change, edit the existing products.life.presentation.components entry, e.g. A101.field.lifeDesign.currency. Keep other settings. Do not create a new scope manifest registration. For product-wide changes use presentation.templates or presentation.components in the existing product definition. A new compatible product needs definition.ts, product-registry.ts, a lazy host file and application-composition.tsx; also update explicit OpenAPI product enums and relevant tests. Use the default coverage field if sufficient; no extra product library, alias or per-product ESLint rule for that case. Custom product libraries use the generic scope:product tag and an import alias. No separate screen/renderer/presentation registry. Add an optional allowedTenants restriction in definition.ts. Do not duplicate inherited defaults. Run pnpm compile:config, verify:config, typecheck and relevant tests. Commit generated files only if changed. Update specs/tests separately as required.

## Baseline and decision record

Concrete source-layout baseline: Delta root policy plus four presentation modules (five files); Delta-12 policy plus three presentation modules (four files); Delta-20 policy plus one composition module (two files). Each is now one source definition. Life product metadata, policy and presentation previously occupied definition.ts, business-rules.ts, templates.ts and components.ts; they now occupy definition.ts alone. Health uses the identical definition contract and inherits common presentation without empty placeholder files. All four root tenants and 32 sub-tenants use their existing single tenant.ts. PR #7 removed twelve obsolete configuration source files. Existing tenant identity registration and separate product metadata/client host registrations remain. Do not count docs/tests/generated artifacts as production-source fan-out. Actual developer time and broader feature add/remove file counts are not yet measured.

## Retain for safety and simplicity

Request pipeline (per-request scope, authorization, bounded body/error handling), shared form validation, scope inheritance and registered required section protection, lazy product/screen loading, scoped server snapshots, bounded cache and deterministic TypeScript-to-backend export already address demonstrated use cases. Do not delete solely for LOC. Audit cache benefit and registry overhead under representative workload before changing those mechanisms. Existing demo backend uses in-memory data; real persistence, identity, insurer quotation, business ownership and workload requirements remain open. No database selection or new data schema in this refactor.

## Next measurement

Validate a real compatible new product (the illustrative minimal product is covered by core tests, not a complete deployed product). Trace a simple new screen, remove an independent screen, add an inherited tenant, add a product using an existing workflow, and modify a real API field. Record authored source/test/docs/generated counts separately, elapsed implementation and review effort, regressions, and any platform edits. Use results to decide further simplifications. Do not assume the target counts or five-year performance goals have been met.

## Screen entry and API changes

Every new screen declares START (use noInitialization for prepared input); the generator includes it. For initial prerequisites add a typed read-only START and reuse existing scoped queries. Ordinary component APIs use local hooks/services; do not register them in defineScreen or workflows. For new business navigation, emit a typed outcome and change the owning workflow transition function. See [developer lifecycle guide](screen-actions.md).

## Current screen metadata ownership

[Screen-owned configuration](screen-owned-configuration.md) supersedes the previous placement of screen presentation in tenant/product files. For a label, template, layout, component ID or structural override, edit the owning screen metadata under `workspace/screens/metadata/<screen>/metadata.server.ts`. Only tenant-wide business policies and branding remain in tenant definitions; product definitions contain capabilities and business rules. New screens have a local identity and metadata descriptor plus executable START and JSX; register references in the small journey/route assembly and authorize/document the screen. The generator scaffolds these files. No new generated global registries.

## Conditional behavior

Use ordinary React for local conditions. For a coordinated screen presentation change, declare a small local conditional rule against typed input/START data or current query facts. For navigation, use an ordered guard in the owning workflow and dispatch typed validated outcomes. Keep static hierarchy caches separate from live presentation; see [conditional screen flow](conditional-screen-flow.md).

## Cleanup baseline

Use `#workspace/screen-identities` for numbered screen references; obsolete forwarding modules were removed. The presentation resolver requires a screen ID, and new screen overrides must not recreate a global full-scope index. Shared state should be justified by actual consumers; use React state for local controls and TanStack Query for server data. See [cleanup audit](cleanup-audit.md).
