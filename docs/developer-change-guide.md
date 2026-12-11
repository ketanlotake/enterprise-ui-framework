# Routine developer changes — initial charter alignment

## Start here

Read the architecture charter and Phase 0 methodology. For ordinary existing business changes, find the owning scope or feature first; do not modify the platform to add business behavior.

| Task | Primary source to edit | Registration |
| --- | --- | --- |
| Existing tenant label, UI control, optional visibility or template | tenant.ts → presentation | None |
| Existing tenant-product override | tenant.ts → products.<product>.presentation | None |
| Tenant policy | tenant.ts → settings or products.<product> | None; regenerate backend properties when affected |
| Product-wide presentation | products/<product>/definition.ts → presentation | None |
| Product-owned business defaults or composition | products/<product>/definition.ts | Existing product metadata registration |
| New business UI | Owning screen/product React module | Register only required screen/renderer IDs |
| New tenant | New tenant.ts, configuration/index.ts | One explicit identity registration |

For a tenant-product label change, edit the existing products.life.presentation.components entry, e.g. A101.field.lifeDesign.currency. Keep other settings. Do not create a new scope manifest registration. For product-wide changes use presentation.templates or presentation.components in the existing product definition. A new product requires its definition and explicit product-registry entry plus the client host registration as applicable; no separate presentation registration. Do not duplicate inherited defaults. Run pnpm compile:config, verify:config, typecheck and relevant tests. Commit generated files only if changed. Update specs/tests separately as required.

## Baseline and decision record

Concrete source-layout baseline: Delta root policy plus four presentation modules (five files); Delta-12 policy plus three presentation modules (four files); Delta-20 policy plus one composition module (two files). Each is now one source definition. Life product metadata, policy and presentation previously occupied definition.ts, business-rules.ts, templates.ts and components.ts; they now occupy definition.ts alone. Health uses the identical definition contract and inherits common presentation without empty placeholder files. All four root tenants and 32 sub-tenants use their existing single tenant.ts. Compared with main before this PR, remove twelve obsolete configuration source files; no new configuration file is needed. Existing tenant identity registration and separate product metadata/client host registrations remain. Do not count docs/tests/generated artifacts as production-source fan-out. Actual developer time and broader feature add/remove file counts are not yet measured.

## Retain for safety and simplicity

Request pipeline (per-request scope, authorization, bounded body/error handling), shared form validation, scope inheritance and registered required section protection, lazy product/screen loading, scoped server snapshots, bounded cache and deterministic TypeScript-to-backend export already address demonstrated use cases. Do not delete solely for LOC. Audit cache benefit and registry overhead under representative workload before changing those mechanisms. Existing demo backend uses in-memory data; real persistence, identity, insurer quotation, business ownership and workload requirements remain open. No database selection or new data schema in this refactor.

## Next measurement

Trace a simple new screen, remove an independent screen, add an inherited tenant, add a product using an existing workflow, and modify a real API field. Record authored source/test/docs/generated counts separately, elapsed implementation and review effort, regressions, and any platform edits. Use results to decide further simplifications. Do not assume the target counts or five-year performance goals have been met.
