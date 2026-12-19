# Developer guide — make a change

Start with the [architecture](architecture.md) and [A101 execution trace](a101-execution-walkthrough.md). Routine business changes belong to workspace, not framework. Use the smallest supported extension and keep business rules authoritative on the server.

## 1. Find the owning file

| Change | Edit |
| --- | --- |
| A101 common structure | `workspace/screens/A101-information-registration/configuration.server.ts` |
| A101 scoped label, field default, options, layout or structure | `workspace/screens/A101-information-registration/configuration/products/` or `configuration/tenants/` |
| A101 screen behavior or START | `workspace/screens/A101-information-registration/client/screen.tsx` |
| A101 section hierarchy and renderer mapping | `workspace/screens/A101-information-registration/server/compose.tsx` and `client/composition.tsx` |
| A101 NEXT/CLEAR behavior | `workspace/screens/A101-information-registration/client/actions.ts` |
| Cross-screen edit restoration | `workspace/workflows/application/client/ApplicationWorkflow.tsx` (committed draft) and A101 `client/screen.tsx` (restoration) |
| A101 contractor/insured/agent fields | `workspace/screens/A101-information-registration/configuration.server.ts` |
| A105 customer search, results and refresh | `workspace/screens/A105-customer-search/client/composition.tsx` |
| A105 response-driven UI rules | `workspace/screens/A105-customer-search/client/presentation.ts` |
| Life product design | `workspace/screens/A101-information-registration/client/products/life.tsx` |
| Tenant policy or brand | `workspace/tenants/catalogue/src/configuration/tenants/.../tenant.ts` |
| Product capabilities or eligibility | `workspace/tenants/catalogue/src/configuration/products/<product>/definition.ts` |
| Product React bindings | `workspace/apps/portal/src/composition/products/<product>.tsx` |
| Journey destination | `workspace/workflows/application/workflow.ts` |
| Shared business layout | `workspace/screen-templates/src` |
| Generic runtime/control behavior | Owning framework module, platform review |

## 2. Change only one tenant/product presentation

Open [A101 Life rules](../workspace/screens/A101-information-registration/configuration/products/life.ts). Edit the matching rule (do not duplicate a scope). Example excerpt:

```ts
{
    when: { productId: 'life', tenantId: 'delta-12' },
    apply: {
        components: {
            'field.lifeDesign.currency': {
                label: 'Contract currency',
                component: 'radio',
                defaultValue: 'AUD',
                options: ['USD', 'AUD', 'JPY']
            }
        },
        template: { templateId: 'registration-tabbed', sidebarVisible: false }
    }
}
```

Retain existing unrelated properties. IDs are local in metadata and become A101-prefixed during resolution. Register a literal lazy import in the screen-local loader manifest only if adding a module. Do not copy a screen. See [metadata](screen-owned-configuration.md) and [component catalogue](component-catalogue.md).

## 3. Add a field or product-specific panel

1. Decide whether the field is shared, a product-only extension or a distinct design. Reuse common React fields first.
2. Establish the approved field contract and validation; update Zod, OpenAPI and Java mapping/checks if transported.
3. Implement the input and corresponding review row. For a common-panel extension use paired `Fields` and `reviewRows`; for product design use paired input/review and `design:true` in product definition.
4. Declare only actual configurable IDs in owning screen metadata (and review metadata if applicable).
5. Add tests for defaults, validation, review/edit, tenant variation and backend rejection.

## 4. Add a compatible product

Example Travel is illustrative, not currently registered.

1. Add `configuration/products/travel/definition.ts` with business rules, optional design capability and exact optional `allowedTenants`.
2. Register it once in `configuration/product-registry.ts`.
3. Add `workspace/apps/portal/src/composition/products/travel.tsx` using `createProductUiProvider`; register its typed lazy import in `composition/application-workflow-entry.tsx`.
4. Reuse standard coverage and A101–A103. Define coverage options only in the product policy, provide a label function to the UI provider and register a custom Coverage only for genuine differences.
5. Update explicit transport product enums/contracts, Java validation and fixtures as necessary; compile configuration and test eligible/ineligible scope behavior.

See [composition recipe](screen-composition.md). Do not declare empty per-screen registries or copy the standard workflow.

## 5. Add a tenant or subtenant

1. Create the tenant definition with brand, optional parentId and business policy patches.
2. Register the identity once in the existing catalogue manifest.
3. If a screen differs, edit that screen's matching rules; no presentation copies in tenant.ts.
4. Generate scope identity/backend policy outputs and verify inheritance, eligibility and exact-scope authorization. Parent relationship is not user access.

## 6. Add a numbered screen

Run `pnpm generate:screen A106 policy-details` using the next unused ID (A106 at this baseline). Inspect generated files: local identity, configuration.server.ts, client/screen.tsx and the client's Nx project.json. Finish the executable component and mandatory START. For a server-composed journey screen, add the screen-owned server/compose.tsx and its Nx server feature registration, plus one explicit composer reference in the portal registry. Add composition/actions modules only when they clarify substantial screen logic. Register small identity/metadata references in the owning assembly and wire the route or workflow, permission and applicable templates. Generation alone does not grant access or complete registration. Add [screen specification](screens/template.md), update its catalogue and relevant tests. Do not introduce global generated registries.

## 7. Add initial data, APIs or navigation

| Need | Mechanism |
| --- | --- |
| Required initial read | Typed, replay-safe screen START; reuse scoped query |
| Already prepared input | Explicit noInitialization |
| Independent component operation | React hook / TanStack Query and typed service |
| Coordinated screen action | Optional useScreenActions and appropriate loading region |
| Change destination based on result | Typed outcome and guard in owning workflow |
| Change UI after START or current query | Local ConditionalPresentation or ordinary React |

See [screen actions](screen-actions.md) and [conditional flow](conditional-screen-flow.md). Do not perform irreversible writes in START; do not let dynamic UI bypass validation or authorization.

## 8. Verification and PR

```sh
pnpm compile:config       # when configuration source changes
pnpm verify:config
pnpm verify:config-boundary
pnpm verify:layout
pnpm verify:docs
pnpm lint
pnpm typecheck
pnpm test:core
pnpm test
pnpm build
```

Run relevant backend, E2E, Storybook and performance checks; full CI and owner review are required before merge. Commit generated files only when content changes. Document actual evidence and affected screen/product references. See [development workflow](development-workflow.md).

For architecture improvement, measure authored production source fan-out, time and regression impact separately from docs/tests/generated outputs. Historical consolidation and removal evidence is in the [change journal](change-journal.md) and [cleanup audit](cleanup-audit.md); targets are not measured outcomes.
