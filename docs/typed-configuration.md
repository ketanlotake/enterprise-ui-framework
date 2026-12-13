# V1 typed configuration and runtime flow

## Ownership and source of truth

Developers author TypeScript under `workspace/tenants/catalogue/src/configuration/`. The existing catalogue Nx project keeps related contracts, compiler inputs and tenant identity together; a new top-level workspace configuration project was not needed. Platform owns generic hierarchy, layer selection, cache and resolution under framework/configuration. Workspace owns business rules, component settings, screen IDs and compatible templates.

 ```text
configuration/
  contracts.ts
  component-ids.ts
  composition-contracts.ts
  product-contract.ts
  product-registry.ts
  index.ts                      # register each identity once; derive tenant layers
  common/templates.ts
  products/life/definition.ts    # policy, IDs, composition, presentation
  products/health/definition.ts
  tenants/alpha/tenant.ts
  tenants/beta/tenant.ts
  tenants/gamma/tenant.ts
  tenants/delta/
    tenant.ts                   # identity, policy and presentation
    sub-tenants/delta-12/tenant.ts
    sub-tenants/delta-01/tenant.ts ... delta-32/tenant.ts
```

For a tenant or tenant-product change, edit the existing tenant.ts: put screen templates, components and composition under presentation (or products.<product>.presentation). The manifest derives these layers automatically; no additional registration is necessary. Register a new tenant identity in index.ts only once. All 36 current tenant definitions already follow this contract; inherit defaults rather than copying them into empty or redundant sections. Product defaults and optional product-wide presentation both live in definition.ts; the existing product-registry entry automatically supplies its layer. Use `as const satisfies TenantDefinition` for tenants and `as const satisfies ProductDefinition` for products. Tenant configuration is typed against registered exact screen, template, section and component IDs. Product declarations use generic data-only presentation property types to avoid self-referential type inference through the product ID registry; catalogue compilation validates their exact registered IDs and allowed values across every scope. The common A101–A103 workflow derives standard section plans; products opt into design only when needed. Scoped exceptional operations remain typed and validated against compatible section/renderer IDs. Product IDs, business-rule catalogue and product presentation IDs derive from product registrations. Keep source files pure, data-only, no I/O or mutable state. No real customer data or secrets.

## Design flow

1. Edit scope-owned TypeScript; typecheck source contracts (including files outside the application import graph).
2. Run `pnpm compile:config`. Compiler validates catalogue ancestry, known scopes, duplicate layers, product coverage, component IDs, structural composition, component patches and template compatibility across all 360 demo screen scopes.
3. Next.js imports TypeScript directly. `configuration/layers.ts` creates in-memory Maps once per server module instance. The compiler generates only `scope-index.ts` (minimal public identity/ancestry) and `workspace/backend/generated/configuration.properties` (effective Java business validation rules). No application configuration JSON files. Commit deterministic generated artifacts only when their content changes. CI rejects stale output and configuration JSON.
4. Next.js authenticates and authorizes tenant/product before calling the server configuration adapter. Policy resolves in O(ancestry depth) layer lookup; component/template/composition resolvers select only applicable indexed layers, then merge. Caches are process-local, immutable, entry-bounded LRU with hit/miss/eviction/build-time counters.
5. A101–A103 are a single mounted workflow: send effective policy, ancestry, component settings restricted to those three screens, three templates, and effective A101/A102 composition in one serializable snapshot. A104/A105 receive only their own page settings. No extra configuration API round trip. React uses typed product design/coverage and common-panel extensions in the shared workflow; the server continues authoritative validation. Minimal scope identity/ancestry metadata and optional product eligibility restrictions are shared for client cache keys and context validation; full policy/override catalogues are not imported by client graph.
6. Spring Boot packages the generated UTF-8 properties resource via Maven, loads it once into immutable scoped policy records, and compiles DTO field access paths once at startup. The BFF independently resolves the same authoritative rules from TypeScript. Server validation does not trust browser configuration.

See [screen composition](screen-composition.md) for the structural extension workflow.

## Inheritance

Common → product → root tenant → root+product → child tenant → child+product, recursively. Later explicit properties win subject to existing protected constraints. Source order is not precedence. Unknown or ineligible scopes fail closed. Product allowedTenants is an exact allowlist, independent of configuration inheritance; omission keeps all registered tenants eligible, [] disables the product. The compiler generates backend policy scopes only for eligible pairs. Example Delta-12 Life changes A101 to tabbed, keeps AUD default and inherits employer requirement and Advisor code. No changes to existing demo values or version baseline.

## Performance and verification

Server policy/component/application snapshot caches each cap at 128 entries; template/page caches each cap at 512. Eviction is LRU, so maximum entries do not grow with all possible combinations. Each lazy product host has one bounded variant cache keyed by the effective composition, policy and presentation. Cache and UTF-8 serialized snapshot payload byte metrics (count, cumulative and maximum bytes on cache misses) are accessible via configurationStats() in the server configuration catalogue; no public metrics endpoint or production observability stack is exposed. Index storage scales with configured layers; actual byte usage and latency depend on workload and JS engine. The compiler enumerates valid current tenant × product × screen combinations at build time (not per request). Identity metadata includes all known IDs and parents but no other tenant presentation/business overrides.

Core tests compare indexed results with independently assembled unindexed screen-local resolution for every current scope; test route payload isolation, LRU metrics and 10,000 synthetic layers/lookups. Client import graph guard rejects full configuration entry points and server-only modules from client roots. This is static dependency verification, not measured Next bundle size. Core tests report sample serialized workflow/page sizes and synthetic lookup elapsed time; these are not HTTP wire or heap measurements. CI performs typecheck, core, component, build, backend and E2E checks. Actual performance benchmarking of deployed cold starts, memory and browser bundle size remains pending.

## Local development
```sh
pnpm compile:config
pnpm verify:config
pnpm verify:config-boundary
pnpm typecheck
pnpm test:core
pnpm dev
```

For backend-only builds, checked-in generated properties permit Maven without Node, but CI checks exact generation parity before Maven. Configuration changes deploy with the application/backend together; no Redis/database or hot reload of production configuration. Git SHA identifies the deployed revision. All metadata remains V1.

## Format boundary

No JSON files are authored or generated for application configuration (tenant, product, templates, components, or backend validation). Standard npm/Nx/TypeScript tooling manifests and existing HTTP JSON request/response formats are deliberately unchanged. RSC serialization and diagnostic size calculation are not configuration storage. Generated properties contain only effective business rules per tenant/product, not presentation settings. Backend startup storage scales with valid tenant/product combinations; benchmark before substantially expanding the catalogue.

## Current ownership: screen-local descriptors

The [screen-owned configuration guide](screen-owned-configuration.md) supersedes the earlier tenant-owned presentation source layout described above. Local screen descriptors hold template choices, stable configurable component IDs, composition slots and sparse scoped presentation patches. Existing hierarchy precedence, indexed resolution, build validation and generated backend properties are retained. The previous full-scope compatibility view has been removed; compiler and runtime now operate on local descriptors and indexed layers. Page snapshots resolve only the requested screen; workflow snapshots resolve only the relevant workflow screens.
