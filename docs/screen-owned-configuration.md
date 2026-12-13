# Screen-owned metadata and sparse hierarchical overrides

Status: current V1 authoring contract. Historical introduction: PR #10; cleanup removed obsolete compatibility paths.

## Source ownership

```text
workspace/screens/
  A101-information-registration/screen.tsx
  A102-confirmation/screen.tsx
  ...
  application-workflow/src/
  metadata/
    A101-information-registration/
      identity.ts
      metadata.server.ts
    A102-confirmation/
      identity.ts
      metadata.server.ts
    ...
    application-common.ts
    contracts.ts
    identities.ts
    catalogue.server.ts
```

The data-only metadata is in a single nested Nx foundation project under screens. This avoids a dependency cycle between executable screens and the existing server configuration catalogue. It does not require an Nx project per screen. Client-safe identity files declare each screen ID once. The single client-safe identity assembly (`metadata/identities.ts`) derives IDs from these descriptors; consumers import it directly. The small server assembly groups actual application and standalone screen references; there is no generated global registry or runtime folder scanning.

Each descriptor owns the default/supported templates, configurable local IDs, required composition slots, optional product-specific IDs and sparse scoped patches. The first template in its supported list is the default. Shared party and product field names can be reused. No separate central list of thousands of component IDs or screen-specific conditional contract is authored. Generic contracts describe the shape of metadata, not enumerated business screens.

## Example

In A101 metadata, the Delta-12 Life patch declares a tabbed registration layout and local field overrides. IDs are qualified with the owning screen ID when resolving configuration. Tenant Delta-12's tenant.ts retains only parent, branding and business policy; Life's definition retains coverage rules and its design capability.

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

This excerpt omits other properties in the actual patch. Add an override only when behavior differs. A screen descriptor can import smaller patch modules if it grows; no empty override files or full matrix copies.

## Runtime and validation

The existing generic hierarchy selects common, product, root tenant, root tenant-product and subsequent descendant layers. Screen-specific indexes are built lazily in memory and cached by screen; ordinary page snapshots do not merge unrelated screens' patches. The application snapshot still resolves its three registered screens together for the shared form/review workflow. No full-scope compatibility index is constructed. The compiler checks each screen's local descriptors and uses the same indexed layer selection; backend export retains registration field constraints only. Existing route authorization, effective scope cache, required section and renderer validation, START, workflow outcomes and component-owned API calls are retained.

The compiler checks registered identities, directory/descriptor consistency, duplicate scope entries, component IDs, compatible templates, composition and eligible policy scopes. It does not generate new screen, workflow, template or component registry files. Existing scope-index.ts and backend configuration.properties remain required for client-safe identity and server-side authoritative validation. The existing flat backend export and application field-to-API mapping are deliberately unchanged, pending a separate contract/backend design review.

## Developer workflow

For an existing screen, edit its matching override directly, then verify the selected and inherited scopes. For a new screen:

1. Add the executable screen and mandatory START via the screen generator.
2. Complete its local identity and metadata; choose compatible reusable templates and declare only configurable IDs.
3. Register its small identity/metadata reference in the journey or standalone assembly. Wire executable lazy references in the owning workflow or authorized route. Discovery does not grant access.
4. Add only required screen-specific overrides. Tenant/product policies remain in their existing definitions.
5. Update numbered screen specs and tests. Run verify:config, verify:config-boundary, verify:layout, typecheck, test:core, test and production build.

A new tenant or product still has a small explicit identity registration. API transport and Java DTO consolidation, generalized subflows, backend sparse policy redesign and template renderer API redesign are separate follow-up work. These items remain separate design work; do not extend the metadata contract speculatively.

## Evidence

Existing scope/renderer tests and all-scope screen-local versus independently assembled unindexed descriptor parity tests protect behavior. CI must also verify existing generated artifacts and production performance. No local full build/browser measurements are claimed.
