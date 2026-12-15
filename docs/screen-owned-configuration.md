# Screen-owned rule-based configuration and composition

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
      overrides/
        life.ts
        health.ts
    client/
      products/
        life.tsx
        health.tsx
      screen.tsx
      composition.tsx
    server/
      compose.tsx
  A102-confirmation/
    configuration.server.ts
    configuration/
    client/
      products/
        life.ts
  shared/
    products/
      life.ts
  registry/
    contracts.ts
    catalogue.server.ts
    life-policy-fields.ts
```

The common screen descriptor and named ruleLoaders export live together in configuration.server.ts. The descriptor remains data-only; the loader export contains literal lazy imports of existing modules only. Product modules own product-common rules; tenant modules own product-independent exact/group rules; override modules are grouped by product and require both product and tenant selectors. No empty rule files are required. Simple screens may omit unused folders. Data-only definitions and loader references stay in the screen-metadata foundation project; executable code stays in the nested client/server feature projects. Small local action and presentation functions belong in screen.tsx; split only substantial logic. See [ADR-026](decisions/ADR-026.md).

## Rule contract and precedence

A combined rule belongs in configuration/overrides/<product>.ts, not the product-common or tenant-common module. The compiler validates all three module categories and rejects duplicates across them.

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

The authorized request provides screen, product and tenant identity. The existing manager loads only the screen's selected product and override modules and registered tenant-group/tenant modules, evaluates selectors, and composes matching fragments with the common screen descriptor. Dynamic imports use build-time-known paths; user input never constructs a filesystem path. Resolved snapshots remain request-local and serializable. Runtime form and API-response rules use the existing conditional presentation mechanism. A101 now transports common and dynamic section descriptors; RegistrationEntry assembles the React sections in the client. Common START, NEXT and CLEAR bindings select registered handlers.

The compiler deliberately loads all rule modules, validates ownership, scope, components, templates and composition and resolves all combinations with the same runtime loader. Backend artifacts, eligibility and policy contracts are unchanged.

## Executable product ownership

Registration-specific Life bindings and Health coverage renderers live under A101 client/products. The Life component tree and serializable rules live in A101/configuration/products/life.ts and are included only for the resolved Life scope. The shared ConfiguredFormTree renderer recursively creates standard fields and groups. A102 owns the Life review summary. Shared option labels, defaults and validation live under screens/shared/products. Portal product providers wire them into the existing workflow. Catalogue product definitions still own eligibility and policy.

## Developer workflow

Add only the rule files needed for a screen. Register a literal lazy import in the named ruleLoaders export of its local configuration.server.ts, and for a new screen register the manifest in the screen catalogue. Run verify:config, verify:config-boundary, verify:layout, typecheck, test:core, test and build. The architecture review also runs configuration and ownership gates. No separate configuration API or rule engine is introduced.

## Configured output summaries

A101 and A102 Life rules independently select summaryFields from shared data-only descriptors in registry/life-policy-fields.ts: stable row IDs, source field names, labels and display formats. Each screen controls its own field selection and ordering. No runtime amounts are authored in those descriptors. More-specific matching scopes may replace the summary layout or use existing row presentation overrides. The compiler checks every declared row ID. The generic ConfiguredSummary uses existing SummaryRows; neither screen imports the other's business component. A101 transports the summary layout within its dynamic coverage slot alongside the existing required coverage input. A102 consumes its own summary layout with the mounted workflow calculation result.

## Configuration performance

Keep static scope indexes and precomputed ancestry. Reactive rule selection groups applicable rules into scope-ranked buckets in one pass, preserving authored order within each rank and avoiding a comparison sort on every evaluation. For R rules and ancestry depth D, selection and ordering take O(R + D) work and temporary space, excluding condition evaluation and patch merging. Option intersections use sets while preserving the incoming option order. Ancestry paths are built with append and reverse rather than repeated front insertion. These changes do not cache form facts, backend responses, authorization decisions or resolved screen results. The core regression checks precedence, stable same-scope order and exclusion of unrelated scopes. No latency improvement is claimed without measurement.
