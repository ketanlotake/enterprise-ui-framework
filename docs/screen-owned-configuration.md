# Screen-owned rule-based configuration and composition

## Source ownership

```text
workspace/screens/
  A101-information-registration/
    identity.ts
    configuration.server.ts
    common/
      configuration.ts
    products/
      life.ts
      health.ts
    tenants/
      delta.ts
    rules.server.ts
    client/
      products/
        life.tsx
        health.tsx
      screen.tsx
      composition.tsx
      actions.ts
    server/
      compose.tsx
  A102-confirmation/
    configuration.server.ts
    products/
      life.ts
    tenants/
      delta.ts
    rules.server.ts
    client/
      products/
        life.ts
  shared/
    common/
      application.ts
    products/
      life/
        metadata.ts
        client/
          model.ts
    tenants/
      delta/
        metadata.ts
  catalogue/
    catalogue.server.ts
    identities.ts
    contracts.ts
```

The common screen descriptor contains no product/tenant rule imports. A101 common field and action definitions live in its own common/configuration.ts. Shared data-only descriptors remain in the screens foundation; shared executable helpers have a nested feature project. The catalogue holds only references and contracts. A small screen-local loader manifest registers only existing rule files using literal lazy imports. Product modules own all product-specific rules, including tenant-product conditions. Tenant modules own product-independent rules. No empty files are required. Data-only descriptors and manifests stay in the screen-metadata foundation project; executable screen code stays in nested feature projects. The catalogue assembles base descriptors and lazy loader references. Rule modules use `defineScreenRules(identity.id, [...])` to prepare their finite immutable indexes at module initialization; the helper takes ownership of the authored data-only graph. Screen-local descriptors such as registration actions and panel fields are consumed directly from their owner by the screen composer; they are not catalogue exports.

## Architecture selection

Retain screen-first source ownership with tenant/product/screen-aware execution. For the planned 50 screens, 10 products and 4 root tenants, a full tenant-first matrix would have up to 2,000 combinations before subtenants; this is a planning maximum, not an implemented file count. Sparse local rules avoid duplicate product/screen definitions. See [ADR-026](decisions/ADR-026.md) for the comparative decision and [ADR-027](decisions/ADR-027.md) for the refined folder layout and scenario matrix.

## Rule contract and precedence

```ts
{
    when: { productId: 'life', tenantId: 'delta-12' },
    apply: {
        template: { templateId: 'registration-tabbed', sidebarVisible: false },
        components: {
            'field.lifeDesign.currency': { defaultValue: 'AUD' }
        }
    }
}
```

An exact tenant selector matches only that tenant. A tenantGroup selector explicitly opts into group membership, including the group itself. Product-only rules apply to all eligible tenants using that product. Matched fragments are composed using the existing deterministic precedence: common, product, group, group-product, exact tenant, exact tenant-product. Duplicate scope keys are rejected. Tenant hierarchy remains available for authorization and business policy; screen customization does not implicitly inherit exact tenant rules.

## Runtime

The authorized request provides screen, product and tenant identity. The stateless resolver loads only the screen's product module and registered tenant-group/tenant modules, selects shared immutable rule references in scope order, and composes matching fragments with the common screen descriptor. Component-only validation avoids full-screen resolution. Dynamic imports use build-time-known paths; user input never constructs a filesystem path. Resolved snapshots remain request-local and serializable. Runtime form and API-response rules use the existing conditional presentation mechanism. A101 now transports common and dynamic section descriptors; RegistrationEntry assembles the React sections in the client. Common START, NEXT and CLEAR bindings select registered handlers.

The compiler deliberately loads all rule modules, validates ownership, scope, components, templates and composition and resolves all combinations with the same runtime loader. Backend artifacts, eligibility and policy contracts are unchanged.

## Executable product ownership

Registration-specific Life bindings and Health coverage renderers live under A101 client/products. The Life component tree and serializable rules live in A101/products/life.ts and are included only for the resolved Life scope. The shared ConfiguredFormTree renderer recursively creates standard fields and groups. A102 owns the Life review summary. Shared Life field identities and option labels live in shared/products/life/metadata.ts and are consumed directly by configuration and review. Shared executable defaults, coverage formatting and validation live under screens/shared/products/life/client/model.ts. Portal product providers wire them into the existing workflow. Catalogue product definitions still own eligibility and policy.

## Developer workflow

Add only the rule files needed for a screen. Export rules with `defineScreenRules(identity.id, [...])` from the screen-local module, not a raw array. Do not mutate the data-only rules or shared descriptors after definition. Register a literal lazy import in its local rules.server.ts, and for a new screen register the manifest in the screen catalogue. Run verify:config, verify:config-boundary, verify:layout, typecheck, test:core, test and build. The architecture review also runs configuration and ownership gates. No separate configuration API or rule engine is introduced.

## Configured output summaries

A101 and A102 Life rules explicitly import the same policySummaryFields from shared/products/life/metadata.ts: stable row IDs, source field names, labels and display formats. Both screens derive their allowed policy row IDs from it. No runtime amounts are authored in those descriptors. More-specific matching scopes may replace the summary layout or use existing row presentation overrides. The compiler checks every declared row ID. The generic ConfiguredSummary uses existing SummaryRows; neither screen imports the other's business component. A101 transports the summary layout within its dynamic coverage slot alongside the existing required coverage input. A102 consumes its resolved summary layout with the mounted workflow calculation result. The Delta advisor label is similarly shared by explicit imports, with local field/row IDs.

## Configuration performance

Keep static scope indexes and precomputed ancestry. Reactive rule selection groups applicable rules into scope-ranked buckets in one pass, preserving authored order within each rank and avoiding a comparison sort on every evaluation. For R rules and ancestry depth D, selection and ordering take O(R + D) work and temporary space, excluding condition evaluation and patch merging. Option intersections use sets while preserving the incoming option order. Ancestry paths are built with append and reverse rather than repeated front insertion. These changes do not cache form facts, backend responses, authorization decisions or resolved screen results. The core regression checks precedence, stable same-scope order and exclusion of unrelated scopes. No latency improvement is claimed without measurement.

See [ADR-029](decisions/ADR-029.md) for module initialization, structural sharing and the request-specific execution lifecycle.
