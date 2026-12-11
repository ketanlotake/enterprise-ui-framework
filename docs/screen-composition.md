# Typed scoped screen composition — V1

## Ownership and runtime

The platform owns a pure structural resolver and materialization utility in `framework/configuration/src/composition.ts`. The workspace owns common A101/A102 section contracts. Each product registers its own allowed renderer IDs, required sections, initial operations, presentation IDs, policy defaults and optional product-wide presentation in `configuration/products/<product>/definition.ts`. The server-only `product-registry.ts` is the explicit metadata manifest. The common resolver consumes the chosen product definition without product-name checks. Each lazy client host registers coverage, input and summary renderers, defaults and validation hooks; the common screens consume these maps rather than product renderer names. No executable code or React component is stored in configuration.

Request flow: authenticate and authorize → resolve policy, presentation, template and composition from indexed applicable layers → cache the immutable authorized workflow snapshot → load only the selected product host → materialize registered sections → render through the existing screen templates. Other screens retain their current template-based rendering. No configuration HTTP request is added.

## Layers and operations

Common/base → product → parent tenant → parent+product → child tenant → child+product, repeating root-to-leaf. Operations execute in declared order: add, remove, replace, move. A section ID is stable; renderer IDs must be explicitly compatible with that section and product. Unknown IDs, duplicate sections, invalid anchors, incompatible renderer IDs and missing mandatory sections fail closed. Templates can independently choose layout and partial section ordering; coverage remains a separate protected aside/tab. Component properties live in the owning tenant.ts presentation or product definition.ts presentation; changing structure is not a substitute for business validation.

| Scope | A101 | A102 |
| --- | --- | --- |
| Common | Contractor, insured, agent, payment, coverage | Corresponding summaries |
| Life | Adds Life product fields; selects Life coverage | Adds Life product design summary |
| Health | Selects Health coverage | Common summary |
| Delta-20 Health | Replaces coverage renderer with Delta-20 variant | Common summary |

Employer inputs and validation remain derived from the authoritative policy, not arbitrary presentation visibility. The acknowledgement and submit actions remain protected. The existing shared transport DTO/schema remains compatible; the product-specific required-design check lives in the product validation hook. Spring Boot injects registered ProductPayloadRule beans to enforce payload applicability without a product-name check in ApplicationService. Existing legacy transport optionality is intentionally preserved.

## Developer workflow

1. For a new component, implement reusable React code in the owning domain/product module.
2. For a common section, extend `composition-contracts.ts` and `component-ids.ts`. For a product section, extend the product's `definition.ts`, declare its required sections and compatible renderer IDs, and register the corresponding React renderer in its lazy product host. Register confirmation edit targets using stable registration section IDs.
3. Put default structural operations in the product definition. Put tenant/product/sub-tenant exceptions in the existing tenant.ts under presentation.composition or products.<product>.presentation.composition. The manifest derives the layer; no separate registration. Use the typed TenantDefinition contract.
4. Run `pnpm compile:config`, `pnpm verify:config`, `pnpm verify:config-boundary`, `pnpm typecheck`, `pnpm test:core` and the UI/CI tests. Update screen specifications for any new behavior.

For a new product, register its metadata in `product-registry.ts` and its lazy host in `application-composition.tsx`; the product ID union, policy catalogue and presentation ID union derive from the registration. Add new transport/backend contracts and product-specific validation only as required. No changes to the generic resolver or shared registration/confirmation rendering should be needed for compatible extensions.

The demo does not introduce additional real product fields, business rules, screens or tenant entitlements. The initial pilot covers the existing A101/A102 workflow and two demo products. Performance needs measured production evidence; metadata cache bounds and product lazy loading are preserved.

The retired legacy structural resolver, generic SectionRenderer and client hierarchical slot registry (and their superseded tests) are removed. Generic ScreenRuntime, template registry, security and workflow tests remain.

## Generic boundary audit
Platform field helpers require an explicit screen ID and accept arbitrary qualified identifiers. Common composition iterates registered screen contracts instead of listing output IDs. Shared templates receive aside IDs/labels, progress steps, tab deferral behavior, and optional section-label aliases from screen/renderer registrations. Demo identities and sample customer names live in dedicated fixtures, not shared runtime branches. The shared insurance workflow and existing transport DTO remain domain-specific by design. `pnpm verify:layout` checks framework imports and known registered business identifiers; it is a guardrail, not a proof of absence of all coupling.

Screen identities and workflow membership are registered in `workspace/tenants/catalogue/src/screen-ids.ts`; snapshots and services consume that declaration through the shared entry point. Product-specific transport schema logic resides under `workspace/services/data-access/src/contracts/`; the API shape is unchanged. The shared HTTP adapter no longer declares product fields. Known product/tenant literal checks also cover selected shared runtime modules, with registrations, product definitions, API contracts and fixtures excluded by ownership.
