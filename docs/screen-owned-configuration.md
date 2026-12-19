# Screen-first model-driven recipes and isolated scope rules

## Source ownership

```text
workspace/screens/
  registry/
    application-common.ts
    life-options.ts
    life-model.ts
    contracts.ts
    catalogue.server.ts
  A101-information-registration/
    identity.ts
    configuration.server.ts
    configuration/
      products/life.ts
      tenants/delta.ts
      overrides/life.delta.ts
      overrides/life.delta-12.ts
      overrides/health.delta-20.ts
    client/screen.tsx
    client/composition.tsx
    client/products/
    server/compose.tsx
  A102-confirmation/
    configuration.server.ts
    configuration/
      products/life.ts
      tenants/delta.ts
      overrides/life.delta-12.ts
    client/products/life.ts
  A103-completion/
    configuration.server.ts
    configuration/tenants/delta-12.ts
  A104-dashboard/
  A105-customer-search/
```

The numbered screen owns its common recipe and optional indexed literal `ruleLoaders` in configuration.server.ts. The shared Life model defines 13 input descriptors and five calculated outputs. A101 selects input groups and policy rows; A102 uses the same field identities, labels/options and independent review formatting and conditions. No customer data is stored in definitions. Actual JSX, START/actions and server composition remain screen-owned. The screen metadata foundation owns rule and model files; executable feature projects retain their Nx boundaries. Do not add empty rules or split a cohesive model solely to reduce line count.

## Screen-local rule contract

A rule contains one product, one tenant or group, or one product–tenant/group combination for **only the owning screen**. Example from A101's configuration/overrides/life.delta-12.ts (excerpt):

```ts
export default {
    when: { productId: 'life', tenantId: 'delta-12' },
    apply: {
        template: { templateId: 'registration-tabbed', sidebarVisible: false },
        components: { 'field.lifeDesign.currency': { defaultValue: 'AUD' } },
    },
} as const satisfies ScreenRule;
```

Register the literal import in that screen's common metadata (`ruleLoaders.overrides.life['delta-12']`). Scope packs spanning multiple screens are not used. Exact tenant selectors do not inherit; tenantGroup explicitly includes descendants and itself. Precedence remains common, product, root-to-leaf tenant/group and product–tenant/group at each ancestry level. The resolver qualifies local IDs and protects mandatory restrictions.

## Runtime and output

The authorized request supplies screen, product, tenant and ancestry. The catalogue finds the screen's metadata first and indexes its product, tenant and nested combination loaders. Independent candidates load concurrently; only matching rules are composed. Ancestor candidates are checked for exact/group semantics. The compiler verifies registration versus local directories, scope ownership, duplicate scopes, IDs, templates, composition and generated policy export. No runtime directory discovery, new engine, configuration HTTP API or precomputed scope matrix.

A101 preserves three Life input groups, dynamic conditions, required coverage, reset/calculation actions and five initially empty policy rows. Only validated mounted calculation results populate them; A102 displays the matching result without recalculation. Specialized product React bindings remain available. A105 customer search applies its own reactive presentation; navigation and authoritative backend policy remain unchanged.

## Developer workflow

| Change | Owner |
| --- | --- |
| Common screen recipe / loader references | Numbered screen configuration.server.ts |
| Life input/output definitions | registry/life-model.ts |
| Product-only screen recipe | Owning screen configuration/products/<product>.ts |
| Tenant/group common | Owning screen configuration/tenants/<tenant>.ts |
| Combination exception | Owning screen configuration/overrides/<product>.<tenant>.ts |
| New local scope rule | Register one literal import in the owning screen's configuration.server.ts |
| Screen execution and actions | Owning client/screen.tsx |
| Special component | Owning client/products module |
| Navigation | Owning workflow |

Run verify:config, verify:config-boundary, verify:layout, typecheck, test:core, test, build and performance verification. See [ADR-027](decisions/ADR-027.md) for the complete decision, ratings, estimates and measured counts.

## Configuration performance

Keep static scope indexes and precomputed ancestry. Reactive rule selection groups applicable rules into scope-ranked buckets in one pass, preserving authored order within each rank and avoiding a comparison sort on every evaluation. For R rules and ancestry depth D, selection and ordering take O(R + D) work and temporary space, excluding condition evaluation and patch merging. Option intersections use sets while preserving the incoming option order. Ancestry paths are built with append and reverse rather than repeated front insertion. These changes do not cache form facts, backend responses, authorization decisions or resolved screen results. The core regression checks precedence, stable same-scope order and exclusion of unrelated scopes. No latency improvement is claimed without measurement.
