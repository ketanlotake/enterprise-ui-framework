# V1 typed configuration and runtime flow

## Ownership and source of truth

Developers author TypeScript under `workspace/tenants/catalogue/src/configuration/`. The existing catalogue Nx project keeps related contracts, compiler inputs and tenant identity together; a new top-level workspace configuration project was not needed. Platform owns generic hierarchy, layer selection, cache and resolution under framework/configuration. Workspace owns business rules, component settings, screen IDs and compatible templates.

```text
configuration/
  contracts.ts
  index.ts                       # explicit module manifest
  common/templates.ts
  products/life/{business-rules,templates,components}.ts
  products/health/business-rules.ts
  tenants/alpha/tenant.ts
  tenants/beta/tenant.ts
  tenants/gamma/tenant.ts
  tenants/delta/
    tenant.ts
    templates.ts
    components.ts
    products/life/{templates,components}.ts
    sub-tenants/delta-12/
      tenant.ts
      templates.ts
      products/life/{templates,components}.ts
    sub-tenants/delta-01/tenant.ts ... delta-32/tenant.ts
```

Only create override files when needed; import them into the manifest. Use `as const satisfies TemplateSettings`, `ComponentSettings` or `TenantDefinition`. Screen IDs, template IDs and template section IDs are typed by screen; component setting keys are typed by screen prefix, properties and values, but a complete component-ID registry is not yet implemented. Keep source files pure, data-only, no I/O or mutable state. No real customer data or secrets.

## Design flow

1. Edit scope-owned TypeScript; typecheck source contracts (including files outside the application import graph).
2. Run `pnpm compile:config`. Compiler validates catalogue ancestry, known scopes, duplicate layers, product coverage, component patches and template compatibility across all 360 demo screen scopes.
3. Generated JSON is deterministic: tenant-catalog.json and component-config.json are consumed by Spring Boot; template-config.json is generated compatibility/reference metadata; configuration-index.json indexes layers by tuple key; scope-index.json contains only identity/ancestry metadata. Commit generated files with source changes. Never edit generated JSON directly. CI `pnpm verify:config` fails on drift.
4. Next.js authenticates and authorizes tenant/product before calling the server configuration adapter. Policy resolves in O(ancestry depth) layer lookup; component/template resolvers select only applicable indexed layers, then merge. Caches are process-local, immutable, entry-bounded LRU with hit/miss/eviction/build-time counters.
5. A101–A103 are a single mounted workflow: send effective policy, ancestry, component settings restricted to those three screens and three templates in one serializable snapshot. A104/A105 receive only their own page settings. No extra configuration API round trip. React uses typed registered renderers and the same workflow; the server continues authoritative validation. Minimal scope identity/ancestry metadata is shared for client cache keys and context validation; full policy/override catalogues are not imported by client graph.
6. Spring Boot packages the generated tenant/component JSON through the existing Maven resources; BFF independently resolves authoritative constraints. No user-modifiable configuration is trusted by server validation.

## Inheritance

Common → product → root tenant → root+product → child tenant → child+product, recursively. Later explicit properties win subject to existing protected constraints. Source order is not precedence. Unknown scopes fail closed. Example Delta-12 Life changes A101 to tabbed, keeps AUD default and inherits employer requirement and Advisor code. No changes to existing demo values or version baseline.

## Performance and verification

Server policy/component/application snapshot caches each cap at 128 entries; template/page caches each cap at 512. Eviction is LRU, so maximum entries do not grow with all possible combinations. Product variant cache is bounded per registered coverage implementation. Cache and UTF-8 serialized snapshot payload byte metrics (count, cumulative and maximum bytes on cache misses) are accessible via configurationStats() in the server adapter; no public metrics endpoint or production observability stack is exposed. Index storage scales with configured layers; actual byte usage and latency depend on workload and JS engine. The compiler enumerates valid current tenant × product × screen combinations at build time (not per request). Identity metadata includes all known IDs and parents but no other tenant presentation/business overrides.

Core tests compare indexed results with full-layer resolution for every current scope; test route payload isolation, LRU metrics and 10,000 synthetic layers/lookups. Client import graph guard rejects full configuration entry points and server-only modules from client roots. This is static dependency verification, not measured Next bundle size. Core tests report sample workflow/page JSON sizes and synthetic lookup elapsed time; these are not HTTP wire or heap measurements. CI performs typecheck, core, component, build, backend and E2E checks. Actual performance benchmarking of deployed cold starts, memory and browser bundle size remains pending.

## Local development
```sh
pnpm compile:config
pnpm verify:config
pnpm verify:config-boundary
pnpm typecheck
pnpm test:core
pnpm dev
```

For backend-only builds, checked-in generated JSON permits Maven without Node, but CI checks exact generation parity before Maven. Configuration changes deploy with the application/backend together; no Redis/database or hot reload of production configuration. Git SHA identifies the deployed revision. All metadata remains V1.
