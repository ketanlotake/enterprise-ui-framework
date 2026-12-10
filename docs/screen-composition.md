# Typed scoped screen composition — V1

## Ownership and runtime

The platform owns a pure structural resolver and materialization utility in `framework/configuration/src/composition.ts`. The workspace owns base A101/A102 section definitions, allowed renderer IDs and compatibility, the registered presentation IDs, and the scope-owned composition modules under `workspace/tenants/catalogue/src/configuration`. React code lives in numbered screens and the lazy product hosts. No executable code or React component is stored in configuration.

Request flow: authenticate and authorize → resolve policy, presentation, template and composition from indexed applicable layers → cache the immutable authorized workflow snapshot → load only the selected product host → materialize registered sections → render through the existing screen templates. Other screens retain their current template-based rendering. No configuration HTTP request is added.

## Layers and operations

Common/base → product → parent tenant → parent+product → child tenant → child+product, repeating root-to-leaf. Operations execute in declared order: add, remove, replace, move. A section ID is stable; renderer IDs must be explicitly compatible with that section and product. Unknown IDs, duplicate sections, invalid anchors, incompatible renderer IDs and missing mandatory sections fail closed. Templates can independently choose layout and partial section ordering; coverage remains a separate protected aside/tab. Component properties remain in `components.ts`; changing structure is not a substitute for business validation.

| Scope | A101 | A102 |
| --- | --- | --- |
| Common | Contractor, insured, agent, payment, coverage | Corresponding summaries |
| Life | Adds Life product fields; selects Life coverage | Adds Life product design summary |
| Health | Selects Health coverage | Common summary |
| Delta-20 Health | Replaces coverage renderer with Delta-20 variant | Common summary |

Employer inputs and validation remain derived from the authoritative policy, not arbitrary presentation visibility. The acknowledgement and submit actions remain protected. Existing field schemas and backend checks are unchanged.

## Developer workflow

1. For a new component, implement reusable React code in the owning domain/product module.
2. Register its stable section and compatible renderer IDs in `composition-contracts.ts`, bind the renderer in the owning screen or product host, and register any configurable presentation IDs in `component-ids.ts`.
3. Add or override only the relevant section in the relevant product or tenant `composition.ts` module and import the module in the explicit manifest. Use the `CompositionSettings` type and stable IDs.
4. Run `pnpm compile:config`, `pnpm verify:config`, `pnpm verify:config-boundary`, `pnpm typecheck`, `pnpm test:core` and the UI/CI tests. Update screen specifications for any new behavior.

The demo does not introduce additional real product fields, business rules, screens or tenant entitlements. The initial pilot covers the existing A101/A102 workflow and two demo products. Performance needs measured production evidence; metadata cache bounds and product lazy loading are preserved.

The retired legacy structural resolver, generic SectionRenderer and client hierarchical slot registry (and their superseded tests) are removed. Generic ScreenRuntime, template registry, security and workflow tests remain.
