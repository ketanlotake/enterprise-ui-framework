# Component configuration — current contract

## Source and resolution

Author screen-specific component properties in `workspace/screens/<screen>/configuration.server.ts`, under sparse `overrides[].components`. Tenant definitions own business policy/branding; product definitions own capabilities and coverage. Do not place presentation patches in those files.

Example A101 local patch (from the Delta-12 Life scope):

```ts
{tenantId:'delta-12',productId:'life',
 components:{'field.lifeDesign.currency':{
   label:'Contract currency',component:'radio',
   defaultValue:'AUD',options:['USD','AUD','JPY']
 }}}
```

The layer builder qualifies the ID as A101.field.lifeDesign.currency. Merge order is common → product → each ancestor tenant → ancestor/product. Resolved snapshots are immutable and scoped. See [typed configuration](typed-configuration.md).

## Supported behavior

| Category | Examples / boundaries |
| --- | --- |
| Presentation | label, description, supported variants, columns, order, initial expansion |
| Controls | Registered select/radio adapters; raw MUI internals are not automatically configurable |
| Optional visibility | Only explicitly opted-in optional controls; required fields/actions protected |
| Defaults and constraints | Supported choices, required additions, read-only with default, numeric/length limits and precision |
| Structure | Registered screen composition and templates; no arbitrary executable configuration |
| Events | Typed rules.events bindings for supported interactions and registered screen-local actions. Enabled attached buttons require onClick; disabled unconnected buttons may omit it. |

Inherited constraints cannot be weakened; options must remain compatible with product rules. BFF and Java validate configured restrictions, but full business/insurer validation parity remains open. New IDs/properties require a consuming renderer or validation adapter and tests. See [component catalogue](component-catalogue.md).

## Live presentation

Use local ConditionalPresentation for typed START/query/form facts. UI-only patches can change label, description, order, columns, variant, disabled and explicitly optional visibility; they cannot change authoritative required/options/default constraints, enable statically disabled controls, or grant access. See [conditional flow](conditional-screen-flow.md).

Run `pnpm compile:config`, `pnpm verify:config`, typecheck and relevant tests for changes; commit generated outputs only if changed.
