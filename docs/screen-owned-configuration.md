# Model-driven screen recipes and scope packs

## Source ownership

```text
workspace/screens/
  registry/
    application-common.ts
    life-options.ts
    life-model.ts
    contracts.ts
    catalogue.server.ts
    configuration/
      products/life.ts
      tenants/delta.ts
      tenants/delta-12.ts
      overrides/life.delta.ts
      overrides/life.delta-12.ts
      overrides/health.delta-20.ts
  A101-information-registration/
    identity.ts
    configuration.server.ts
    client/screen.tsx
    client/composition.tsx
    client/products/
    server/compose.tsx
  A102-confirmation/
    identity.ts
    configuration.server.ts
    client/screen.tsx
    client/composition.tsx
    client/products/life.ts
  A103-completion/
  A104-dashboard/
  A105-customer-search/
```

The numbered screen's configuration.server.ts is its typed common recipe, using the existing metadata contract. Product model definitions are reusable data, not shared business React components. The Life model defines 13 input descriptors and five calculated outputs. A101 selects and orders the input groups and policy rows; A102 uses the same field identities, labels/options and independent review formatting and conditions. No customer data is stored in definitions. Actual JSX, START/actions and server composition remain owned by their screen. The existing metadata foundation owns all pack files; executable feature projects retain their Nx boundaries.

## Scope pack contract

A pack contains exactly one product, one tenant or group, or one product–tenant/group combination. Its screens object contains only affected screen IDs. Example from overrides/life.delta-12.ts (excerpt):

```ts
export default {
    when: { productId: 'life', tenantId: 'delta-12' },
    screens: {
        A101: {
            template: { templateId: 'registration-tabbed', sidebarVisible: false },
            components: { 'field.lifeDesign.currency': { defaultValue: 'AUD' } },
        },
        A102: { template: { templateId: 'confirmation-tabbed' } },
    },
};
```

No unrelated tenant conditions in a product or override pack. Exact tenant selectors do not inherit; tenantGroup explicitly includes descendants and the group itself. Existing precedence is common, product, root-to-leaf tenant/group and product–tenant/group at each ancestry level. The resolver still qualifies local IDs and protects mandatory restrictions.

## Runtime and output

The authorized request supplies screen, product, tenant and ancestry. The catalogue uses literal lazy-import references indexed by product and tenant and a nested product/tenant override lookup. Independent modules load concurrently; the active screen is selected by key. A pack can initialize other screen entries for the selected scope, but only the active entry reaches the existing resolver. Ancestor candidates are checked for exact/group semantics. The compiler verifies every registered pack and screen, duplicate scopes, IDs, templates, composition and generated policy export. No runtime directory discovery, new engine, configuration HTTP API or precomputed scope matrix.

A101 preserves the three Life input groups, dynamic presentation rules, required coverage, reset/calculation actions and five initially empty policy rows. Only validated mounted calculation results populate them; A102 displays the matching result without recalculation. Specialized product React bindings remain available. A105 customer search still applies its own reactive presentation; workflow navigation and authoritative backend policy remain unchanged.

## Developer workflow

| Change | Owner |
| --- | --- |
| Common screen recipe | Numbered screen configuration.server.ts |
| Life input/output definitions | registry/life-model.ts |
| Product-only screen recipe | registry/configuration/products/life.ts, selected screen entry |
| Tenant/group common | registry/configuration/tenants/<tenant>.ts |
| Combination exception | registry/configuration/overrides/<product>.<tenant>.ts |
| New scope pack | Register one literal import in registry/catalogue.server.ts |
| Screen execution and actions | Owning client/screen.tsx |
| Special component | Owning client/products module |
| Navigation | Owning workflow |

Run verify:config, verify:config-boundary, verify:layout, typecheck, test:core, test, build and performance verification. See [ADR-026](decisions/ADR-026.md) for the complete decision matrix, trade-offs and measured source counts.

## Configuration performance

Keep static scope indexes and precomputed ancestry. Reactive rule selection groups applicable rules into scope-ranked buckets in one pass, preserving authored order within each rank and avoiding a comparison sort on every evaluation. For R rules and ancestry depth D, selection and ordering take O(R + D) work and temporary space, excluding condition evaluation and patch merging. Option intersections use sets while preserving the incoming option order. Ancestry paths are built with append and reverse rather than repeated front insertion. These changes do not cache form facts, backend responses, authorization decisions or resolved screen results. The core regression checks precedence, stable same-scope order and exclusion of unrelated scopes. No latency improvement is claimed without measurement.
