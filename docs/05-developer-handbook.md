# 05 — Developer handbook

**Audience:** application and product developers, new joiners, technical leads.  
**Owner:** application engineering leads; the platform team owns reusable framework contracts.

## Start here

1. Run the application using [repository setup](../README.md) and review [capabilities](02-framework-capabilities.md).
2. Review [system design](03-system-design.md) to identify the owning screen and source boundary.
3. Make the smallest application-level change using the recipes below; keep business metadata and logic with the owning screen/product.
4. Reference [component/template IDs](reference/ui-catalogue.md), [configuration precedence](reference/screen-configuration.md), and [workflow actions/events](reference/workflow-and-interactions.md) rather than duplicating framework mechanisms.
5. Update the [screen specification](screens/template.md) and relevant tests; follow [engineering governance](06-engineering-governance.md).

Platform-owned framework facilities are not a routine extension point for product, tenant or screen customization. New abstractions require demonstrated need. Exact edit recipes follow.


## Detailed chapters

- [Developer guide — make a change](#developer-change-guide)

<a name="developer-change-guide"></a>

## Developer guide — make a change

Start with the [architecture](03-system-design.md#architecture) and [A101 execution trace](reference/a101-execution-walkthrough.md#a101-execution-walkthrough). Routine business changes belong to workspace, not framework. Use the smallest supported extension and keep business rules authoritative on the server.

<a name="developer-change-guide--1-find-the-owning-file"></a>

### 1. Find the owning file

| Change | Edit |
| --- | --- |
| A101 common sections and their children | `app/screens/application/A101-information-registration/components/common.ts` |
| A101 allowed templates and stable IDs | `app/screens/application/A101-information-registration/configuration.server.ts` |
| A101 scoped label, field default, options, layout or structure | `app/screens/application/A101-information-registration/rules/scope/products/` or `rules/scope/tenants/` |
| A101 screen behavior or START | `app/screens/application/A101-information-registration/client/screen.tsx` |
| A101 section hierarchy and renderer mapping | `app/configuration/catalogue/screen-resolver.ts` and `client/composition.tsx` |
| A101 NEXT/CLEAR behavior | `app/screens/application/A101-information-registration/client/actions.ts` |
| Cross-screen edit restoration | `app/journeys/application/client/ApplicationWorkflow.tsx` (committed draft) and A101 `client/screen.tsx` (restoration) |
| A101 screen actions and event bindings | `app/screens/application/A101-information-registration/actions.ts` |
| A101 live Life visibility/required/disabled rules | `app/screens/application/A101-information-registration/rules/presentation/life.ts` |
| A102 common review sections and rows | `app/screens/application/A102-confirmation/components/common.ts` |
| A105 customer search, results and refresh | `app/screens/customer/A105-customer-search/client/composition.tsx` |
| A105 response-driven UI rules | `app/screens/customer/A105-customer-search/client/rules.ts` |
| Life product design fields/layout properties (all tenants) | `app/screens/application/A101-information-registration/components/life.ts` |
| Life product React renderer | `app/screens/application/A101-information-registration/client/products/life.tsx` |
| Life premium calculation and reset handlers | `app/screens/application/A101-information-registration/client/life-actions.ts` |
| Tenant policy or brand | `app/tenants/<tenant>/tenant.ts`; sub-tenants in `app/tenants/<parent>/subtenants.ts` |
| Product capabilities or eligibility | `app/products/<product>/definition.ts` |
| Product React bindings | `app/portal/src/composition/products/<product>.tsx` |
| Journey destination | `app/journeys/application/workflow.ts` |
| Shared business layout | `app/templates` |
| Generic runtime/control behavior | Owning framework module, platform review |

<a name="developer-change-guide--2-change-only-one-tenantproduct-presentation"></a>

### 2. Change only one tenant/product presentation

Open [A101 Life rules](../app/screens/application/A101-information-registration/rules/scope/products/life.ts). Edit the matching rule (do not duplicate a scope). Example excerpt:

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

Retain existing unrelated properties. IDs are local in metadata and become A101-prefixed during resolution. Register a literal lazy import in the screen-local loader manifest only if adding a module. Do not copy a screen. See [metadata](reference/screen-configuration.md#screen-owned-configuration) and [component catalogue](reference/ui-catalogue.md#component-catalogue).

<a name="developer-change-guide--3-add-a-field-or-product-specific-panel"></a>

### 3. Add a field or product-specific panel

1. Decide whether the field is common, a product-only extension or a distinct design. Edit the complete section in components/common.ts or the product tree in components/<product>.ts. For an extra component present only under a scope, use the existing rule selector and sparse composition patch; for model/API conditions on optional fields, edit the presentation rule. Reuse common React fields first.
2. Establish the approved field contract and validation; update Zod, OpenAPI and Java mapping/checks if transported.
3. Implement the input and corresponding review row. For a common-panel extension use paired `Fields` and `reviewRows`; for product design use paired input/review and `design:true` in product definition.
4. Declare only actual configurable IDs in owning screen metadata (and review metadata if applicable).
5. Add tests for defaults, validation, review/edit, tenant variation and backend rejection.

<a name="developer-change-guide--4-add-a-compatible-product"></a>

### 4. Add a compatible product

Example Travel is illustrative, not currently registered.

1. Add `app/products/travel/definition.ts` with business rules, optional design capability and exact optional `allowedTenants`.
2. Register it once in `app/products/registry.ts`.
3. Add `app/portal/src/composition/products/travel.tsx` using `createProductUiProvider`; register its typed lazy import in `composition/application-workflow-entry.tsx`.
4. Reuse standard coverage and A101–A103. Define coverage options only in the product policy, provide a label function to the UI provider and register a custom Coverage only for genuine differences.
5. Update explicit transport product enums/contracts, Java validation and fixtures as necessary; compile configuration and test eligible/ineligible scope behavior.

See [composition recipe](reference/screen-configuration.md#screen-composition). Do not declare empty per-screen registries or copy the standard workflow.

<a name="developer-change-guide--5-add-a-tenant-or-subtenant"></a>

### 5. Add a tenant or subtenant

1. Create `app/tenants/<tenant>/tenant.ts` with brand and business policy patches. A sub-tenant is one entry with `parentId` in its parent's `app/tenants/<parent>/subtenants.ts`.
2. Register a new top-level tenant once in `app/tenants/registry.ts`; sub-tenant entries are picked up from their parent's file.
3. If a screen differs, edit that screen's matching rules; no presentation copies in tenant.ts.
4. Generate scope identity/backend policy outputs and verify inheritance, eligibility and exact-scope authorization. Parent relationship is not user access.

<a name="developer-change-guide--6-add-a-numbered-screen"></a>

### 6. Add a numbered screen

Run `pnpm generate:screen A106 policy-details policy` using the next unused ID (A106 at this baseline) and the business area folder that owns the screen (`app/screens/policy/`). Inspect generated files: local identity, configuration.server.ts, client/screen.tsx and the client's Nx project.json. Finish the executable component and mandatory START. For an application workflow screen, register its typed entry in app/journeys/application/client/entries.server.tsx. Standalone routes mount their own ScreenRuntime inside ScreenRenderer. Reuse an existing template when the slot contract matches. See [ADR-038](decisions/ADR-038.md). Keep required business facts in the workflow checkpoint schema and structural constraints in the screen definition. The resolver supplies the shared ScreenConfiguration contract. Add composition/actions modules only when they clarify substantial screen logic. Register small identity/metadata references in the owning assembly and wire the route or workflow, permission and applicable templates. Generation alone does not grant access or complete registration. Add [screen specification](screens/template.md), update its catalogue and relevant tests. Do not introduce global generated registries.

<a name="developer-change-guide--7-add-initial-data-apis-or-navigation"></a>

### 7. Add initial data, APIs or navigation

| Need | Mechanism |
| --- | --- |
| Required initial read | Typed, replay-safe screen START; reuse scoped query |
| Already prepared input | Explicit noInitialization |
| Independent component operation | Local React hook and typed service (or existing action controller) |
| Coordinated screen action | Optional useScreenActions and appropriate loading region |
| Change destination based on result | Typed outcome and guard in owning workflow |
| Change UI after START or current query | Local ConditionalPresentation or ordinary React |

See [screen actions](reference/workflow-and-interactions.md#screen-actions) and [conditional flow](reference/workflow-and-interactions.md#conditional-screen-flow). Do not perform irreversible writes in START; do not let dynamic UI bypass validation or authorization.

<a name="developer-change-guide--8-verification-and-pr"></a>

### 8. Verification and PR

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

Run relevant backend, E2E, Storybook and performance checks; full CI and owner review are required before merge. Commit generated files only when content changes. Document actual evidence and affected screen/product references. See [development workflow](06-engineering-governance.md#development-workflow).

For architecture improvement, measure authored production source fan-out, time and regression impact separately from docs/tests/generated outputs. Historical consolidation and removal evidence is in the [change journal](evidence/change-journal.md#change-journal) and [cleanup audit](evidence/audits.md#cleanup-audit); targets are not measured outcomes.
