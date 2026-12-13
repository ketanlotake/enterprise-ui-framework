# Typed configuration — source, resolution and delivery

## 1. Authoring model

| Source | Owns |
| --- | --- |
| `workspace/tenants/catalogue/src/configuration/tenants/**/tenant.ts` | Identity/parent, branding, business policy and tenant-product policy |
| `workspace/tenants/catalogue/src/configuration/products/<product>/definition.ts` | Coverage, design capability, optional eligible tenants and alternate coverage variants |
| `workspace/screens/<screen>/identity.ts` | Stable screen ID, key, name and folder |
| `workspace/screens/<screen>/configuration.server.ts` | Supported templates, local component IDs, required slots and sparse presentation/structural overrides |
| `workspace/screens/registry/identities.ts`, `catalogue.server.ts` | Small explicit screen references |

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
| `scope.ts`, `manager.ts`, `configuration/policy.ts` | Eligible exact scope, ancestry, cached effective policy and pure policy resolution |
| `configuration/layers.ts` | Screen-local indexes, qualified component IDs; built lazily per screen |
| `configuration/screen-resolver.ts` | Combined per-screen presentation and template resolution; independent bounded caches |
| `configuration/composition.ts` | A101/A102 ordered required section plans |
| `manager.ts`, `snapshot.ts` | Immutable application or page snapshot |

On a snapshot cache miss, manager creates a validated screen resolver, reuses its ancestry, resolves policy, then resolves components and templates together for each application screen before resolving composition. The public resolver functions remain available; the serialized snapshot is unchanged.

All files in the table are under `workspace/tenants/catalogue/src`. After authorization, application routes receive scope, ancestry, policy, component map for A101–A103, A101/A102 composition and three templates. Standalone routes receive just their own components and template. The client receives serializable metadata, not the full server catalogue or React functions. No additional configuration HTTP call. The selected host binds the actual React components and schema. See [A101 worked outputs](a101-execution-walkthrough.md).

## 3. Inheritance

Common → product → root tenant → root/product → child tenant → child/product (repeat down ancestry). Later explicit presentation properties win subject to protected business/visibility constraints. Source declaration order does not determine scope precedence. Product eligibility is an exact optional allowlist; no child inheritance of eligibility. User authorization remains independent.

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

| Cache | Maximum entries |
| --- | ---: |
| Server effective policy | 128 |
| Server component configuration | 128 |
| Server application snapshots | 128 |
| Server template/page snapshots (each) | 512 |
| Per lazy product host equivalent variants | 128 |

Process-local bounded LRU caches contain immutable static data, not forms, request/user context or live response-driven presentation. Keys include deployment version/scope/screen as appropriate; variant keys use effective configuration and policy. Server indexes select only applicable layers, not a global full-scope view. `configurationStats()` exposes in-process hit/miss/eviction/build and payload metrics, not a public metrics endpoint.

Core tests check indexed/unindexed parity, screen isolation, LRU and synthetic workloads. These are not production memory, throughput or browser measurements. See [performance](first-render-performance.md), [load test](hierarchical-performance.md).

## 6. Format and safety boundaries

Application configuration is TypeScript; standard tooling JSON and HTTP JSON are not prohibited. Do not serialize executable rule functions or import full server configuration into client roots. Conditional rules use instance-local typed facts, separate from static resolution. Backend constraints must not trust browser values. Dynamic configuration distribution, rollout and invalidation across replicas are future work, not current features.
