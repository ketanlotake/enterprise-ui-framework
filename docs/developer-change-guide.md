# Routine developer changes — initial charter alignment

## Start here

Read the architecture charter and Phase 0 methodology. For ordinary existing business changes, find the owning scope or feature first; do not modify the platform to add business behavior.

| Task | Primary source to edit | Registration |
| --- | --- | --- |
| Existing tenant label, UI control, optional visibility or template | tenant.ts → presentation | None |
| Existing tenant-product override | tenant.ts → products.<product>.presentation | None |
| Tenant policy | tenant.ts → settings or products.<product> | None; regenerate backend properties when affected |
| Product-wide presentation | products/<product>/settings.ts | Only when first adding product-wide settings |
| Product-owned business defaults or composition | products/<product>/definition.ts | Existing product metadata registration |
| New business UI | Owning screen/product React module | Register only required screen/renderer IDs |
| New tenant | New tenant.ts, configuration/index.ts | One explicit identity registration |

For a tenant-product label change, edit the existing products.life.presentation.components entry, e.g. A101.field.lifeDesign.currency. Keep other settings. Do not create a new scope manifest registration. Run pnpm compile:config, verify:config, typecheck and relevant tests. Commit generated files only if changed. Update specs/tests separately as required.

## Baseline and decision record

Concrete source-layout baseline: Delta root policy plus four presentation modules (five files); Delta-12 policy plus three presentation modules (four files); Delta-20 policy plus one composition module (two files). Each is now one source definition. Life product policy defaults previously occupied definition.ts plus business-rules.ts; combine them in definition.ts. Life product presentation formerly used two files; combine in settings.ts. Remove twelve obsolete source files, add one product settings file (eleven fewer configuration source files). Existing tenant identity registration remains. Do not count docs/tests/generated artifacts as production-source fan-out. Actual developer time and broader feature add/remove file counts are not yet measured.

## Retain for safety and simplicity

Request pipeline (per-request scope, authorization, bounded body/error handling), shared form validation, scope inheritance and registered required section protection, lazy product/screen loading, scoped server snapshots, bounded cache and deterministic TypeScript-to-backend export already address demonstrated use cases. Do not delete solely for LOC. Audit cache benefit and registry overhead under representative workload before changing those mechanisms. Existing demo backend uses in-memory data; real persistence, identity, insurer quotation, business ownership and workload requirements remain open. No database selection or new data schema in this refactor.

## Next measurement

Trace a simple new screen, remove an independent screen, add an inherited tenant, add a product using an existing workflow, and modify a real API field. Record authored source/test/docs/generated counts separately, elapsed implementation and review effort, regressions, and any platform edits. Use results to decide further simplifications. Do not assume the target counts or five-year performance goals have been met.
