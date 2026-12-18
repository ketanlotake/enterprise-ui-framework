# Component-driven application workflow — V1

## Ownership and runtime

The standard insurance application is one shared A101 registration, A102 confirmation and A103 completion workflow. Developers use React components and typed props first. A compatible product inherits contractor, insured, agent, payment, coverage and all workflow actions. It declares policy defaults in its own `configuration/products/<product>/definition.ts`; no per-screen registry, required-section list, empty A102 configuration or default structural operations.

`design:true` opts into a mandatory paired product design input and review section. The standard section plan derives its stable IDs and renderer names from the registered product ID; product UI supplies the executable components. `componentIds` is optional and is needed only for extra configurable controls. Presentation settings remain scoped, declarative and typed; the compiler validates exact IDs and allowed values.

The lazy product UI provider uses `createProductUiProvider` with title, coverage title/labels, optional Coverage component, optional paired design input and review projection, optional paired common-panel extensions, defaults and validation. If Coverage is omitted, the standard coverage select is reused. Common components are not copied. A103 needs no product-specific configuration.

Request flow: authenticate and authorize supported tenant/product → resolve policy/presentation/templates and the standard section plan plus exceptional scope overrides → cache immutable authorized snapshot → lazy-load selected product UI provider → render shared sections with selected React extensions. No additional configuration HTTP request. The generic plan/materializer remains for deterministic ordering, existing exceptional replacement and required-section checks, not as the normal developer authoring model.

## Customization order

1. Reuse existing common component.
2. Change typed presentation properties (label, default, choices, supported constraints, template).
3. Add only differing fields inside an existing common panel with `panelExtensions`: supply `Fields` and `reviewRows` together. The common panel and edit target remain; the extension receives the existing React Hook Form context, and review rows read the validated snapshot. Do not use extensions to bypass required fields.
4. Supply `design` input and review for a distinct product design; declare `design:true` in the product definition. Host checks that both required slots agree with the declaration.
5. Use a genuinely different coverage component or exceptional scoped replacement only when necessary. New structural differences beyond supported slots require a design review, not another arbitrary screen DSL.

Example minimal product metadata (illustrative; Travel is not registered by this change):
```typescript
import type { ProductDefinition } from '../../product-contract.ts';

export default {
    businessRules:{coverageOptions:['domestic','international']},
    allowedTenants:['beta']
} as const satisfies ProductDefinition;
```

Example product UI provider with no custom UI:
```tsx
"use client";
import { createProductUiProvider } from './shared';

export default createProductUiProvider({
    id:'travel',
    title:'Travel insurance application',
    coverageTitle:'Travel insurance coverage',
    coverageLabel:value=>({domestic:'Domestic',international:'International'} as Record<string,string>)[value]??value
}).ProductUiProvider;
```
Register metadata in product-registry.ts, lazy host in application-workflow-entry.tsx, update the explicit API product enum and affected tests; regenerate configuration. Tenant business title overrides go in tenant.ts; screen layout overrides go in the owning screen metadata. Only create a separate product Nx library and alias when actual custom React implementation requires it. New business fields also require approved data/transport contracts, authoritative backend validation, defaults and confirmation rendering.

## Existing variations and guarantees

| Scope | A101 | A102 |
| --- | --- | --- |
| Common | Contractor, insured, agent, payment, coverage | Corresponding summary |
| Life | Paired product design input; Life coverage | Product design summary |
| Health | Common panels; Health coverage | Common summary |
| Delta-20 Health | Existing scoped replacement of coverage renderer | Common summary |
| Delta-12 Life | Existing tabbed template, reordered sections, AUD defaults | Tabbed review with product design |

The existing structural resolver still validates exceptional scoped operations under the owning screen metadata overrides[].composition. Coverage and common sections cannot be removed; design input/review are required when opted in. Coverage variants are explicitly declared only for actual alternate implementations. No scope may replace a renderer with one not compatible with the selected product. No new arbitrary custom sections or operations are needed for ordinary extensions. Templates independently choose layout and order. Backend policy, required employer input, acknowledgement, review snapshot and submit guard are unchanged.

## Eligibility

Product metadata may declare optional allowedTenants (exact tenant IDs, no implicit child entitlement). Omission preserves availability across registered tenants; [] disables all. The compiler rejects unknown or duplicate tenant IDs and exports only eligible policy scopes to Spring Boot. Minimal generated TypeScript includes restrictions when present. Workspace selector filters eligibleProducts; context/BFF and server configuration resolvers reject unsupported scopes. Backend independently checks generated scope support and user permissions. Eligibility is not a substitute for user authorization. All existing Life/Health scopes remain eligible.

## Verification and limits

Core regressions cover standard-plan derivation from minimal metadata, required design slots, scope precedence, alternate coverage, eligibility helper and existing 72-scope/360-screen combinations. Component regressions cover partial input and review extension with common fields retained, existing draft/review isolation and Life/Health layouts. Run pnpm compile:config, pnpm verify:config, pnpm verify:config-boundary, pnpm typecheck, pnpm test:core and full CI. No production latency claim. No real new product or insurer rules introduced; Travel is an illustrative configuration only. Existing generic structural resolver is retained for compatibility; reassess after evidence from additional products. See [ADR-010](decisions/ADR-010.md).


Current server-composed journey (ADR-017): each A101–A103 screen owns its server/compose.tsx; the portal registry references composers. The browser receives prepared slots and required interactive props only. Whole-journey configuration and review materialization are no longer runtime APIs. See [persistence-gated workflow](persistence-gated-workflow.md).

Paired panel extensions may be a static product definition or a pure selector receiving the active tenant/product identity. Both input and review use the same binding, while server policy/validation remains authoritative. Use existing scoped configuration before selecting executable variants; see [ADR-027](decisions/ADR-027.md).

## Shared top-region components

The active screen separately resolves `sharedComponents` (stable `shared.*` identifiers and renderer IDs). These are reusable across screens/workflows, unlike common numbered-screen sections and product/tenant-specific dynamic content. A101–A103 explicitly import the same [shared descriptors](../workspace/screens/shared/common/application.ts). Scoped rules may use the same structural operations in `apply.sharedComponents`; the configuration compiler validates compatible renderers for each scope. A104/A105 currently have none. The [top-region renderer](../workspace/screen-templates/src/SharedComponents.tsx) reuses configured order, conditional presentation and ordinary typed React/action hooks; workflow-specific data is projected by [the application model](../workspace/workflows/application/model.tsx). Shared components consume current/committed model and explicit authorized results, not other components' private state or a global store. See [ADR-032](decisions/ADR-032.md) for data contracts, conditions, examples and limitations.
