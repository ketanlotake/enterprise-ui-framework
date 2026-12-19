# Typed configuration — source, resolution and delivery

## 1. Authoring model

| Source | Owns |
| --- | --- |
| `workspace/tenants/catalogue/src/configuration/tenants/**/tenant.ts` | Identity/parent, branding, business policy and tenant-product policy |
| `workspace/tenants/catalogue/src/configuration/products/<product>/definition.ts` | Coverage, design capability, optional eligible tenants and alternate coverage variants |
| `workspace/screens/<screen>/identity.ts` | Stable screen ID, key, name and folder |
| `workspace/screens/<screen>/configuration.server.ts` | Common supported templates, local component IDs and required slots |
| `workspace/screens/<screen>/{products,tenants}/` | Explicit scoped rules and composition fragments |
| `workspace/screens/<screen>/rules.server.ts` | Registered lazy rule module loaders |
| `workspace/screens/catalogue/identities.ts`, `catalogue.server.ts` | Small explicit screen references |
| `workspace/screens/catalogue/contracts.ts; screens/shared/common/application.ts; screens/shared/products/life/metadata.ts` | Shared data-only contracts and descriptors |
| `workspace/screens/shared/products/life/client/model.ts` | Cross-screen product defaults, display formatting and validation |

The source of truth is modular TypeScript, not application JSON. Tenant/product definitions must not duplicate screen-specific settings. Generic contracts and resolver logic live in framework; workspace supplies actual business IDs and values. See [screen metadata](screen-owned-configuration.md) for authoring examples.

## 2. Server execution

```mermaid
flowchart LR
    Route[Authorized route] --> Manager[manager.ts]
    Manager --> Policy[Policy and ancestry]
    Manager --> Layers[Screen-local indexed layers]
    Layers --> C[Component / composition / template resolution]
    Policy --> Snapshot[Immutable route snapshot]
    C --> Snapshot
    Snapshot --> Host[Selected client host / page]
```

| Source | Result |
| --- | --- |
| `scope.ts`, `manager.ts`, `configuration/policy.ts` | Eligible exact scope, ancestry, effective policy and pure policy resolution |
| `workspace/screens/catalogue/contracts.ts` and `catalogue.server.ts` | Prepare immutable rule-module indexes once; select exact matching fragments in precedence order |
| `configuration/screen-resolver.ts` | Stateless full-screen, component-only and template-only resolution; fresh effective snapshots |
| `configuration/composition.ts` | A101/A102 ordered required section plans |
| `manager.ts`, `snapshot.ts` | Immutable application or page snapshot |

The manager calls the stateless `resolveScreenConfiguration(scope, screenId)`. Rule modules export `defineScreenRules(identity.id, [...])`; their immutable index is prepared once on module evaluation. Requests load only the matching modules, select already-prepared references and merge the required output. The validation path uses `resolvePresentation` without constructing templates, form trees or composition. The serialized snapshot shape is unchanged.

Unless otherwise noted, files in the table are under `workspace/tenants/catalogue/src`. After authorization, application entry receives scope, ancestry, policy and only A101's configuration; transitions resolve only the committed destination screen. Standalone routes receive just their own components and template. The client receives serializable metadata, not the full server catalogue or React functions. No additional configuration HTTP call. The selected host binds the actual React components and schema. See [A101 worked outputs](a101-execution-walkthrough.md).

## 3. Explicit rule composition

Common → product → matching tenant-group → matching tenant-group/product → exact tenant → exact tenant/product. Group membership is explicit; exact tenant rules do not inherit. Matched fragments retain deterministic scope precedence and protected business/visibility constraints. Policy and branding inheritance remain separate. Product eligibility is an exact optional allowlist; no child inheritance of eligibility. User authorization remains independent.

Example Delta-12 Life: coverage narrowed to 20m by tenant policy; mandatory employer inherited from Delta Life; A101 tabbed layout and AUD currency default from screen metadata. No copied screen or tenant-wide presentation manifest.

## 4. Compiler and generated files

```sh
pnpm compile:config
pnpm verify:config
pnpm verify:config-boundary
pnpm typecheck
pnpm test:core
```

The compiler validates all current eligible scopes (72 demo combinations, 360 screen scopes), identities, ancestry, duplicate override scopes, component IDs, template compatibility, composition and business policy. Commit generated outputs only when changed:

| Generated output | Purpose |
| --- | --- |
| `workspace/tenants/catalogue/src/scope-index.ts` | Minimal client-safe identities, ancestry and eligibility |
| `workspace/backend/generated/configuration.properties` | Effective Java coverage/employer and applicable field restrictions |

No generated global screen/component/template/workflow registry. Next imports authored TypeScript directly. Java loads immutable exported policy at startup and validates independently. The export is currently flat; a sparse backend export redesign is not part of the current implementation. Frontend and backend must deploy compatible configuration and contracts together.

## 5. Performance and lifetime

Literal lazy rule loaders remain registered at module initialization. Each selected module owns a finite, encapsulated index of deeply frozen authored rules; normalization and prefixing happen once on evaluation. A request selects references from these indexes, reuses immutable unmodified component values and product-only base composition, and creates a fresh effective snapshot. See [ADR-029](decisions/ADR-029.md) for lifetimes, benchmarks and trade-offs. There is no LRU, cache key for resolved results, eviction or hit/miss metric. Product variants are created for the current journey; no cross-journey variant registry retains them. Existing stage timing and production browser/load tests remain applicable. Core tests verify deterministic values, independent result identity, indexed/unindexed parity and scope isolation. See [ADR-015](decisions/ADR-015.md).

## 6. Format and safety boundaries

Application configuration is TypeScript; standard tooling JSON and HTTP JSON are not prohibited. Do not serialize executable rule functions or import full server configuration into client roots. Conditional rules use instance-local typed facts, separate from static resolution. Backend constraints must not trust browser values. Dynamic configuration distribution, rollout and invalidation across replicas are future work, not current features.

Optional screen-owned component event bindings use the same selected scope fragments (`apply.events`), with the most-specific binding replacing the same component/event pair. A101 merges these with its common bindings, validates compatible active targets and actions, and serializes `rules.events` separately from `rules.presentation`. Execution remains client-side and business-owned. See [ADR-034](decisions/ADR-034.md).
