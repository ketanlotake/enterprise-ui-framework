# Screen-owned metadata and sparse hierarchical overrides

Status: current V1 authoring contract. Historical introduction: PR #10; cleanup removed obsolete compatibility paths.

## Source ownership

```text
workspace/screens/
  A101-information-registration/
    identity.ts
    configuration.server.ts
    configuration/
      products/
        life.ts
      tenants/
        delta.ts
        delta-12.ts
        delta-20.ts
    client/
      project.json
      screen.tsx
      composition.tsx
      actions.ts
  A102-confirmation/
    identity.ts
    configuration.server.ts
    client/
      ...
  registry/
    application-common.ts
    contracts.ts
    identities.ts
    catalogue.server.ts
```

Data-only metadata belongs to the screens-root Nx foundation project. Each numbered screen's view is a nested feature project, so the server catalogue can import screen descriptors without importing executable React code or creating a dependency cycle. Client-safe identity files declare each ID once. The single identity assembly (`registry/identities.ts`) derives IDs; the small server assembly groups actual application and standalone descriptors. Shared descriptor contracts stay in the foundation project. See [ADR-014](decisions/ADR-014.md).

Each descriptor owns the default/supported templates, configurable local IDs, required composition slots, optional product-specific IDs and sparse scoped patches. The first template in its supported list is the default. Shared party and product field names can be reused. No separate central list of thousands of component IDs or screen-specific conditional contract is authored. Generic contracts describe the shape of metadata, not enumerated business screens.

## Example

In A101's `configuration/tenants/delta-12.ts`, the Delta-12 Life patch declares a tabbed registration layout and local field overrides. IDs are qualified with the owning screen ID when resolving configuration. Tenant Delta-12's tenant.ts retains only parent, branding and business policy; Life's definition retains coverage rules and its design capability.

```ts
{
    tenantId:'delta-12',
    productId:'life',
    template:{templateId:'registration-tabbed',sidebarVisible:false},
    components:{
        'field.lifeDesign.currency':{label:'Contract currency',defaultValue:'AUD',options:['USD','AUD','JPY']}
    }
}
```

This excerpt omits other properties in the actual patch. Add an override only when behavior differs. Keep the descriptor's screen metadata and compose its `overrides` array with explicit imports and spreads from `configuration/products/<product>.ts` and `configuration/tenants/<tenant>.ts`. Each module exports a readonly array of scoped patches; keep tenant-wide and tenant-product patches for the same tenant together, including sub-tenants as flat files in `tenants/`. Create a file and folder only when a patch exists; no intermediate registries, empty override files or full matrix copies. The existing descriptor contract and runtime precedence are unchanged.

## Runtime and validation

The existing generic hierarchy selects common, product, root tenant, root tenant-product and subsequent descendant layers. Screen-specific indexes are built once at module initialization from static definitions; ordinary page snapshots do not merge unrelated screens' patches. The application snapshot still resolves its three registered screens together for the shared form/review workflow. No full-scope compatibility index is constructed. The compiler checks each screen's local descriptors and uses the same indexed layer selection; backend export retains registration field constraints only. Existing route authorization, required section and renderer validation, START, workflow outcomes and component-owned API calls are retained.

The compiler checks registered identities, directory/descriptor consistency, duplicate scope entries, component IDs, compatible templates, composition and eligible policy scopes. It does not generate new screen, workflow, template or component registry files. Existing scope-index.ts and backend configuration.properties remain required for client-safe identity and server-side authoritative validation. The existing flat backend export and application field-to-API mapping are deliberately unchanged, pending a separate contract/backend design review.

## Developer workflow

For an existing screen, edit its matching product or tenant override module directly, then verify the selected and inherited scopes. For a new screen:

1. Add the executable screen and mandatory START via the screen generator.
2. Complete its local identity and metadata; choose compatible reusable templates and declare only configurable IDs.
3. Register its small identity/metadata reference in the journey or standalone assembly. Wire executable lazy references in the owning workflow or authorized route. Discovery does not grant access.
4. Add only required screen-specific overrides in the matching product or tenant module and import/spread it in the screen descriptor. Tenant/product policies remain in their existing definitions.
5. Update numbered screen specs and tests. Run verify:config, verify:config-boundary, verify:layout, typecheck, test:core, test and production build.

A new tenant or product still has a small explicit identity registration. API transport and Java DTO consolidation, generalized subflows, backend sparse policy redesign and template renderer API redesign are separate follow-up work. These items remain separate design work; do not extend the metadata contract speculatively.

## Evidence

Existing scope/renderer tests and all-scope screen-local versus independently assembled unindexed descriptor parity tests protect behavior. CI must also verify existing generated artifacts and production performance. No local full build/browser measurements are claimed.

## Screen-owned product implementations

Registration-specific Life design, presentation rules and Health coverage variants belong to A101's `client/products/`. The Life review summary belongs to A102's `client/products/`. Defaults, option labels and validation shared by registration and confirmation belong to `screens/shared/products/life.ts`. Portal product providers only wire these implementations into the journey; catalogue product definitions still own eligibility and policy. The former standalone `workspace/products/` projects are removed. The shared screen feature library has no dependency on numbered screen projects.
