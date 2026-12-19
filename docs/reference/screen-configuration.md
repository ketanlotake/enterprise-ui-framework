# Screen configuration, composition and ownership reference

**Audience:** platform and application leads. Detailed ownership, configuration resolution, composition and scoped variation contracts. Read [system design](../03-system-design.md) first.

## Detailed chapters

- [Ownership and dependency boundaries](#workspace-framework)
- [Responsibility-based workspace hierarchy](#responsibility-hierarchy)
- [Typed configuration — source, resolution and delivery](#typed-configuration)
- [Screen-owned rule-based configuration and composition](#screen-owned-configuration)
- [Component-driven application workflow — V1](#screen-composition)

<a name="workspace-framework"></a>

## Ownership and dependency boundaries

Platform and application development have different responsibilities. See [architecture](../03-system-design.md#architecture) for the system map and [developer guide](../05-developer-handbook.md#developer-change-guide) for concrete edit recipes.

| Owner | Source | Responsibility |
| --- | --- | --- |
| Platform | framework/contracts, configuration, screen-engine, request-pipeline, http-client, design-system, layout-primitives | Generic contracts, scope/cache/merge, START/actions, query runtime, request execution, HTTP transport, UI controls and generic layouts/frames/display primitives |
| Development | app/portal, shell, screens, journeys, templates, products, tenants, configuration | Business routes, session/access integration, screen metadata, workflow, components, business template compositions, policy and product extensions |
| Shared frontend/backend | app/data-access, app/contracts | Transport, schema and API contract |
| Backend | backend | Java service and independent authorization, validation and persistence semantics |
| Release/QA | tools, app/tests, CI | Verification and delivery; feature owners maintain tests |

<a name="workspace-framework--allowed-direction"></a>

### Allowed direction

```text
workspace application / screens / product code
                    ↓
workspace shared business modules
                    ↓
framework generic APIs
```

Framework never imports workspace business IDs or components. The runtime-neutral HTTP transport has a server-only adapter in workspace. Nx/ESLint and layout checks enforce declared boundaries. CODEOWNERS is interim; real team handles and required reviews are repository-administrator work.

<a name="workspace-framework--screen-ownership"></a>

### Screen ownership

A101–A103 have separate definitions and one mounted application workflow. A104 and A105 are standalone route views. IDs are globally stable across tenants/products; see [catalogue](../screens/README.md). The `screens` root is a foundation Nx project for data-only identity/configuration and the registry. Each numbered screen has a nested `client` feature project. Journey model and pure transitions live under `app/journeys/application`, with a separate `client` feature project that imports screen views. Screen client projects import only the shared model, not the mounted workflow client. This keeps the Nx graph acyclic without duplicating UI or weakening dependency rules. See [responsibility hierarchy](#responsibility-hierarchy). All 22 business template IDs, their registry and scoped adapters live in workspace. Platform supplies application-independent layouts, frames, action bars and comparison/timeline display primitives through `#framework/layout-primitives/index.tsx`; callers supply content, labels and presentation values. See [template ownership](ui-catalogue.md#screen-templates--ownership). Use `#app/screens/catalogue/identities.ts` for stable IDs. Imports use only two aliases, `#framework/*` and `#app/*`, followed by the file path (see [ADR-040](../decisions/ADR-040.md)).

<a name="workspace-framework--when-adding-functionality"></a>

### When adding functionality

- Existing screen presentation: edit local metadata.
- New business logic: change the owning screen, product or workflow; extract a shared module only for demonstrated cross-screen use.
- Generic capability: platform review, demonstrate repeated use or mandatory safety need.
- API fields: agree both sides; keep server validation authoritative.
- New screen: allocate next unused ID, run generator, register explicit references, authorize, specify and test. Do not scaffold placeholders for all planned screens.

See [setup](../../README.md), [template contract](ui-catalogue.md#screen-templates), [metadata ownership](#screen-owned-configuration) and [PR rules](../06-engineering-governance.md#development-workflow).

---

<a name="folder-structure"></a>

## Folder structure

[ADR-040](../decisions/ADR-040.md) sets this layout. Every product, tenant and screen has one folder, and imports use only two aliases: `#framework/<path>` and `#app/<path>`, where the path is the file path under that folder.

```text
framework/                    platform only; no product, tenant or screen IDs
  contracts/ configuration/ screen-engine/ request-pipeline/ http-client/
  design-system/ layout-primitives/
app/                          business application
  portal/                     Next.js routes, access, composition roots
  shell/                      header, footer, navigation
  configuration/              scope, policy and screen resolution (catalogue/ is server-only)
  products/                   registry.ts, contract.ts, <product>/definition.ts
    life/                     metadata.ts (shared Life IDs) and client/ (shared Life helpers)
  tenants/                    registry.ts, contract.ts, <tenant>/tenant.ts
    delta/subtenants.ts       all Delta sub-tenants in one file
    extensions/               tenant React extensions
  templates/                  business screen templates and registry
  journeys/application/       journey model, transitions and client runtime
  screens/
    catalogue/                identities, contracts and explicit screen references
    shared/common/            data-only descriptors reused by several screens
    application/A101… A103…   numbered screens grouped by business area
    home/A104-dashboard/
    customer/A105-customer-search/
  data-access/ contracts/     transport and OpenAPI contract
  tests/                      unit, integration, e2e and performance tests
backend/                      Spring Boot service and generated policy properties
tools/                        compiler, verifiers and generators
```

A new numbered screen goes in the business-area folder that owns it: `pnpm generate:screen A106 policy-details policy`. A product or tenant with no differences needs only its definition entry. The later steps of the restructure series (journeys as data, shared sections with variants, file-name scopes, menu from screen metadata and generators) are tracked in [ADR-040](../decisions/ADR-040.md#delivery-series).

---

<a name="responsibility-hierarchy"></a>

## Responsibility-based workspace hierarchy

Read [ADR-014](../decisions/ADR-014.md) for the decision and [A101 trace](a101-execution-walkthrough.md#a101-execution-walkthrough) for a working example. Platform mechanisms stay in framework; the development team owns the business structure.

<a name="responsibility-hierarchy--as-is--to-be"></a>

### AS-IS → TO-BE

Historical record of the ADR-014 consolidation; paths are the pre-[ADR-040](../decisions/ADR-040.md) names. See [folder structure](#folder-structure) for the current layout.

```text
AS-IS                             TO-BE
workspace/screens/                workspace/screens/
  A101.../screen.tsx                A101.../
  metadata/A101.../                   identity.ts
    identity.ts                       configuration.server.ts
    metadata.server.ts                client/
  metadata/identities.ts                screen.tsx
  metadata/catalogue.server.ts          composition.tsx
  application-workflow/src/             actions.ts
    index.tsx                           project.json
    model.tsx                         metadata/
    sections.tsx                        identities.ts
    workflow.ts                         catalogue.server.ts
                                        contracts.ts
                                  workspace/workflows/application/
                                    model.tsx
                                    sections.ts
                                    workflow.ts
                                    client/
                                      ApplicationWorkflow.tsx
```

A102 has the same substantial composition/action split. A103–A105 need only screen.tsx in client, plus their local configuration, identity and project file. The project files express Nx boundaries, not new runtime calls. The catalogue is a small explicit descriptor assembly, not a generated full matrix. Shared data-only descriptors (application-common.ts and life-metadata.ts) stay in the screen-metadata foundation; executable shared product helpers stay in screens/shared.

```text
workspace/apps/portal/src/          workspace/apps/portal/src/
  context.ts, session.ts             access/
  demo-access.ts                     composition/
  configuration.ts                     configuration.ts
  application-workflow-entry.tsx          application-workflow-entry.tsx
  variants/                           products/
    shared.tsx                           product-ui-provider.tsx
    life.tsx, health.tsx                 life.tsx, health.tsx
  bff.ts, services.ts                 api/
                                       bff.ts, services.ts
```

```text
catalogue/src/
  manager.ts                       → manager.ts (fresh snapshot + policy resolution)
  hierarchy.ts                     → manager.ts
  configuration/policy.ts          → configuration/policy.ts (pure)
  component-configuration.ts       → configuration/screen-resolver.ts
  template-configuration.ts        → configuration/screen-resolver.ts
  configuration/composition.ts     → configuration/composition.ts
  configuration/composition-contracts.ts → configuration/composition.ts
  configuration/layers.ts          → configuration/layers.ts
```

Eight resolution files became five in the historical consolidation; ADR-029 subsequently removes layers.ts and moves static rule preparation to the owning rule modules. This count excludes unrelated contracts, policies, tenant definitions and build metadata. The overall repository is not expected to have fewer files in every area.

<a name="responsibility-hierarchy--screen-hierarchy-and-responsibilities"></a>

### Screen hierarchy and responsibilities

| Responsibility | Owner | Input → output |
| --- | --- | --- |
| Configuration | local configuration.server.ts, catalogue | Scope and descriptors → effective policy, component props, composition plan and template |
| Workflow | app/journeys/application/workflow.ts | Current state and event → next state |
| Workflow model | app/journeys/application/model.tsx | Product variant → validation and default data |
| Workflow runtime | client/ApplicationWorkflow.tsx | Committed acknowledgement and prepared view → active view and journey state |
| Draft restoration | ApplicationWorkflow.tsx and A101 client/screen.tsx | Committed BACK → retained snapshot and restored form/panel state |
| Lifecycle | framework screen engine, local screen definition | Screen input + START → ready data or safe failure |
| Composition / hierarchy | client/composition.tsx, workspace templates | Section plan and form/panel state → ordered React elements |
| Screen actions | client/actions.ts | Input and action → local result or typed workflow event |
| UI | client/screen.tsx, domain/product components | Prepared inputs + action/section bindings → screen |

<a name="responsibility-hierarchy--dependency-graph-build-time"></a>

### Dependency graph (build-time)

```mermaid
flowchart TD
    Portal --> Catalogue
    Portal --> Runtime[Journey runtime]
    Runtime --> View[Numbered screen client]
    Runtime --> Model[Shared journey model]
    View --> Model
    View --> Catalogue
    Model --> Catalogue
    Catalogue --> Meta[Screen foundation descriptors]
    View --> Meta
    Model --> Meta
    Meta --> Framework
    View --> Framework
    Runtime --> Framework
    Catalogue --> Framework
```

Do not import the mounted workflow client from a screen client project, or executable screen clients from the descriptor registry. Server-only configuration must not enter a browser dependency graph. This graph groups other allowed shared dependencies for readability.

<a name="responsibility-hierarchy--developer-entry-point"></a>

### Developer entry point

Open the numbered screen folder first: configuration for scoped changes, client/screen for lifecycle and UI, composition for sections, actions for operations. For navigation use workflow.ts; for committed transitions and cross-screen draft transfer use ApplicationWorkflow.tsx. A101 owns form restoration. A simple new screen uses the generator and no empty composition/actions files. See tsconfig.base.json for current project-level imports.

Full CI, owner review and comparative production performance checks are required before accepting the refactoring; no speedup is asserted.

---

<a name="typed-configuration"></a>

## Typed configuration — source, resolution and delivery

<a name="typed-configuration--1-authoring-model"></a>

### 1. Authoring model

| Source | Owns |
| --- | --- |
| `app/tenants/**/tenant.ts` | Identity/parent, branding, business policy and tenant-product policy |
| `app/products/<product>/definition.ts` | Coverage, design capability, optional eligible tenants and alternate coverage variants |
| `app/screens/<screen>/identity.ts` | Stable screen ID, key, name and folder |
| `app/screens/<screen>/configuration.server.ts` | Common supported templates, local component IDs and required slots |
| `app/screens/<screen>/components/common.ts`, `components/<product>.ts` | Complete common sections with children; product-only field trees and static render properties |
| `app/screens/<screen>/rules/{products,tenants}/` | Explicit scoped rules, sparse component/template patches and conditional composition fragments |
| `app/screens/<screen>/rules/presentation/<product>.ts`, `client/rules.ts` | Data-only selected presentation predicates or executable client-only rules |
| `app/screens/<screen>/actions.ts`, `client/actions.ts` | Data-only action/event bindings; executable screen-owned handlers |
| `app/screens/<screen>/rules.server.ts` | Registered lazy rule module loaders |
| `app/screens/catalogue/identities.ts`, `catalogue.server.ts` | Small explicit screen references |
| `app/screens/catalogue/contracts.ts; screens/shared/common/application.ts; app/products/life/metadata.ts` | Shared data-only contracts and descriptors |
| `app/products/life/client/model.ts` | Cross-screen product defaults, display formatting and validation |

The source of truth is modular TypeScript, not application JSON. Tenant/product definitions must not duplicate screen-specific settings. Generic contracts and resolver logic live in framework; workspace supplies actual business IDs and values. See [screen metadata](#screen-owned-configuration) for authoring examples.

<a name="typed-configuration--2-server-execution"></a>

### 2. Server execution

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
| `app/screens/catalogue/contracts.ts` and `catalogue.server.ts` | Prepare immutable rule-module indexes once; select exact matching fragments in precedence order |
| `configuration/screen-resolver.ts` | Stateless full-screen, component-only and template-only resolution; fresh effective snapshots |
| `configuration/composition.ts` | A101/A102 ordered required section plans |
| `manager.ts`, `snapshot.ts` | Immutable application or page snapshot |

The manager calls the stateless `resolveScreenConfiguration(scope, screenId)`. Rule modules export `defineScreenRules(identity.id, [...])`; their immutable index is prepared once on module evaluation. Requests load only the matching modules, select already-prepared references and merge the required output. The validation path uses `resolvePresentation` without constructing templates, form trees or composition. The serialized snapshot shape is unchanged.

Unless otherwise noted, files in the table are under `app/configuration`. After authorization, application entry receives scope, ancestry, policy and only A101's configuration; transitions resolve only the committed destination screen. Standalone routes receive just their own components and template. The client receives serializable metadata, not the full server catalogue or React functions. No additional configuration HTTP call. The selected host binds the actual React components and schema. See [A101 worked outputs](a101-execution-walkthrough.md#a101-execution-walkthrough).

<a name="typed-configuration--3-explicit-rule-composition"></a>

### 3. Explicit rule composition

Common → product → matching tenant-group → matching tenant-group/product → exact tenant → exact tenant/product. Group membership is explicit; exact tenant rules do not inherit. Matched fragments retain deterministic scope precedence and protected business/visibility constraints. Policy and branding inheritance remain separate. Product eligibility is an exact optional allowlist; no child inheritance of eligibility. User authorization remains independent.

Example Delta-12 Life: coverage narrowed to 20m by tenant policy; mandatory employer inherited from Delta Life; A101 tabbed layout and AUD currency default from screen metadata. No copied screen or tenant-wide presentation manifest.

<a name="typed-configuration--4-compiler-and-generated-files"></a>

### 4. Compiler and generated files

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
| `app/configuration/scope-index.ts` | Minimal client-safe identities, ancestry and eligibility |
| `backend/generated/configuration.properties` | Effective Java coverage/employer and applicable field restrictions |

No generated global screen/component/template/workflow registry. Next imports authored TypeScript directly. Java loads immutable exported policy at startup and validates independently. The export is currently flat; a sparse backend export redesign is not part of the current implementation. Frontend and backend must deploy compatible configuration and contracts together.

<a name="typed-configuration--5-performance-and-lifetime"></a>

### 5. Performance and lifetime

Literal lazy rule loaders remain registered at module initialization. Each selected module owns a finite, encapsulated index of deeply frozen authored rules; normalization and prefixing happen once on evaluation. A request selects references from these indexes, reuses immutable unmodified component values and product-only base composition, and creates a fresh effective snapshot. See [ADR-029](../decisions/ADR-029.md) for lifetimes, benchmarks and trade-offs. There is no LRU, cache key for resolved results, eviction or hit/miss metric. Product variants are created for the current journey; no cross-journey variant registry retains them. Existing stage timing and production browser/load tests remain applicable. Core tests verify deterministic values, independent result identity, indexed/unindexed parity and scope isolation. See [ADR-015](../decisions/ADR-015.md).

<a name="typed-configuration--6-format-and-safety-boundaries"></a>

### 6. Format and safety boundaries

Application configuration is TypeScript; standard tooling JSON and HTTP JSON are not prohibited. Do not serialize executable rule functions or import full server configuration into client roots. Conditional rules use instance-local typed facts, separate from static resolution. Backend constraints must not trust browser values. Dynamic configuration distribution, rollout and invalidation across replicas are future work, not current features.

Optional screen-owned component event bindings use the same selected scope fragments (`apply.events`), with the most-specific binding replacing the same component/event pair. A101 merges these with its common bindings, validates compatible active targets and actions, and serializes `rules.events` separately from `rules.presentation`. Execution remains client-side and business-owned. See [ADR-034](../decisions/ADR-034.md).

---

<a name="screen-owned-configuration"></a>

## Screen-owned rule-based configuration and composition

<a name="screen-owned-configuration--source-ownership"></a>

### Source ownership

```text
app/screens/
  A101-information-registration/
    identity.ts
    configuration.server.ts
    components/
      common.ts
      life.ts
    actions.ts
    rules/
      presentation/life.ts
      scope/products/
        life.ts
        health.ts
      scope/tenants/
        delta.ts
    rules.server.ts
    client/
      products/
        life.tsx
        health.tsx
      life-actions.ts
      screen.tsx
      composition.tsx
      actions.ts
  A102-confirmation/
    identity.ts
    configuration.server.ts
    components/
      common.ts
    rules/
      scope/products/
        life.ts
      scope/tenants/
        delta.ts
    rules.server.ts
    client/
      products/
        life.ts
      screen.tsx
      composition.tsx
      actions.ts
  A103–A105/ (same conventions, only files needed)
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

The common screen descriptor contains no product/tenant rule imports. A101 and A102 group common sections with their children in components/common.ts; each metadata file derives its common composition from those complete descriptors. A101 static Life fields and render properties live in components/life.ts, presentation predicates in rules/presentation/life.ts, action and event bindings in actions.ts, and executable common action handlers in client/actions.ts and Life-specific handlers in client/life-actions.ts (lazy with Life). Product rule modules assemble these fragments with sparse scope selectors, rather than mixing field definitions, rules and implementations. Simple screens do not need empty component or action files. See [ADR-036](../decisions/ADR-036.md). Shared data-only descriptors remain in the screens foundation; shared executable helpers have a nested feature project. The catalogue holds only references and contracts. A small screen-local loader manifest registers only existing rule files using literal lazy imports. Product modules own all product-specific rules, including tenant-product conditions. Tenant modules own product-independent rules. No empty files are required. Data-only descriptors and manifests stay in the screen-metadata foundation project; executable screen code stays in nested feature projects. The catalogue assembles base descriptors and lazy loader references. Rule modules use `defineScreenRules(identity.id, [...])` to prepare their finite immutable indexes at module initialization; the helper takes ownership of the authored data-only graph. Screen-local descriptors such as registration actions and panel fields are referenced by the owning metadata and assembled by the resolver; they are not catalogue exports.

<a name="screen-owned-configuration--architecture-selection"></a>

### Architecture selection

Retain screen-first source ownership with tenant/product/screen-aware execution. For the planned 50 screens, 10 products and 4 root tenants, a full tenant-first matrix would have up to 2,000 combinations before subtenants; this is a planning maximum, not an implemented file count. Sparse local rules avoid duplicate product/screen definitions. See [ADR-026](../decisions/ADR-026.md) for the comparative decision and [ADR-027](../decisions/ADR-027.md) for the refined folder layout and scenario matrix.

<a name="screen-owned-configuration--rule-contract-and-precedence"></a>

### Rule contract and precedence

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

<a name="screen-owned-configuration--runtime"></a>

### Runtime

The authorized request provides screen, product and tenant identity. The stateless resolver loads only the screen's product module and registered tenant-group/tenant modules, selects shared immutable rule references in scope order, and composes matching fragments with the common screen descriptor. Component-only validation avoids full-screen resolution. Dynamic imports use build-time-known paths; user input never constructs a filesystem path. Resolved snapshots remain request-local and serializable. Runtime form and API-response rules use the existing conditional presentation mechanism. A101 now transports common and dynamic section descriptors; RegistrationEntry assembles the React sections in the client. Common START, NEXT and CLEAR bindings select registered handlers.

The compiler deliberately loads all rule modules, validates ownership, scope, components, templates and composition and resolves all combinations with the same runtime loader. Backend artifacts, eligibility and policy contracts are unchanged.

<a name="screen-owned-configuration--executable-product-ownership"></a>

### Executable product ownership

Registration-specific Life bindings and Health coverage renderers live under A101 client/products. The Life component tree lives in A101/components/life.ts; the lazy A101/rules/scope/products/life.ts selects it together with the independent presentation and event fragments only for the resolved Life scope. The shared ConfiguredFormTree renderer recursively creates standard fields and groups. A102 owns the Life review summary. Shared Life field identities and option labels live in app/products/life/metadata.ts and are consumed directly by configuration and review. Shared executable defaults, coverage formatting and validation live under app/products/life/client/model.ts. Portal product providers wire them into the existing workflow. Catalogue product definitions still own eligibility and policy.

<a name="screen-owned-configuration--developer-workflow"></a>

### Developer workflow

Add only the rule files needed for a screen. Export rules with `defineScreenRules(identity.id, [...])` from the screen-local module, not a raw array. Do not mutate the data-only rules or shared descriptors after definition. Register a literal lazy import in its local rules.server.ts, and for a new screen register the manifest in the screen catalogue. Run verify:config, verify:config-boundary, verify:layout, typecheck, test:core, test and build. The architecture review also runs configuration and ownership gates. No separate configuration API or rule engine is introduced.

<a name="screen-owned-configuration--configured-output-summaries"></a>

### Configured output summaries

A101 and A102 Life rules explicitly import the same policySummaryFields from app/products/life/metadata.ts: stable row IDs, source field names, labels and display formats. Both screens derive their allowed policy row IDs from it. No runtime amounts are authored in those descriptors. More-specific matching scopes may replace the summary layout or use existing row presentation overrides. The compiler checks every declared row ID. The generic ConfiguredSummary uses existing SummaryRows; neither screen imports the other's business component. A101 transports the summary layout within its dynamic coverage slot alongside the existing required coverage input. A102 consumes its resolved summary layout with the mounted workflow calculation result. The Delta advisor label is similarly shared by explicit imports, with local field/row IDs.

<a name="screen-owned-configuration--configuration-performance"></a>

### Configuration performance

Keep static scope indexes and precomputed ancestry. Reactive rule selection groups applicable rules into scope-ranked buckets in one pass, preserving authored order within each rank and avoiding a comparison sort on every evaluation. For R rules and ancestry depth D, selection and ordering take O(R + D) work and temporary space, excluding condition evaluation and patch merging. Option intersections use sets while preserving the incoming option order. Ancestry paths are built with append and reverse rather than repeated front insertion. These changes do not cache form facts, backend responses, authorization decisions or resolved screen results. The core regression checks precedence, stable same-scope order and exclusion of unrelated scopes. No latency improvement is claimed without measurement.

See [ADR-029](../decisions/ADR-029.md) for module initialization, structural sharing and the request-specific execution lifecycle.

---

<a name="screen-composition"></a>

## Component-driven application workflow — V1

<a name="screen-composition--ownership-and-runtime"></a>

### Ownership and runtime

The standard insurance application is one shared A101 registration, A102 confirmation and A103 completion workflow. Developers use React components and typed props first. A compatible product inherits contractor, insured, agent, payment, coverage and all workflow actions. It declares policy defaults in its own `configuration/products/<product>/definition.ts`; no per-screen registry, required-section list, empty A102 configuration or default structural operations.

`design:true` opts into a mandatory paired product design input and review section. The standard section plan derives its stable IDs and renderer names from the registered product ID; product UI supplies the executable components. `componentIds` is optional and is needed only for extra configurable controls. Presentation settings remain scoped, declarative and typed; the compiler validates exact IDs and allowed values.

The lazy product UI provider uses `createProductUiProvider` with title, coverage title/labels, optional Coverage component, optional paired design input and review projection, optional paired common-panel extensions, defaults and validation. If Coverage is omitted, the standard coverage select is reused. Common components are not copied. A103 needs no product-specific configuration.

Request flow: authenticate and authorize supported tenant/product → resolve policy/presentation/templates and the standard section plan plus exceptional scope overrides → cache immutable authorized snapshot → lazy-load selected product UI provider → render shared sections with selected React extensions. No additional configuration HTTP request. The generic plan/materializer remains for deterministic ordering, existing exceptional replacement and required-section checks, not as the normal developer authoring model.

<a name="screen-composition--customization-order"></a>

### Customization order

1. Reuse existing common component.
2. Change typed presentation properties (label, default, choices, supported constraints, template).
3. Add only differing fields inside an existing common panel with `panelExtensions`: supply `Fields` and `reviewRows` together. The common panel and edit target remain; the extension receives the existing React Hook Form context, and review rows read the validated snapshot. Do not use extensions to bypass required fields.
4. Supply `design` input and review for a distinct product design; declare `design:true` in the product definition. Host checks that both required slots agree with the declaration.
5. Use a genuinely different coverage component or exceptional scoped replacement only when necessary. New structural differences beyond supported slots require a design review, not another arbitrary screen DSL.

Example minimal product metadata (illustrative; Travel is not registered by this change):
```typescript
import type { ProductDefinition } from '../../product-contract.ts';

export default {
    businessRules:{coverageOptions:['domestic','international']},
    allowedTenants:['beta']
} as const satisfies ProductDefinition;
```

Example product UI provider with no custom UI:
```tsx
"use client";
import { createProductUiProvider } from './shared';

export default createProductUiProvider({
    id:'travel',
    title:'Travel insurance application',
    coverageTitle:'Travel insurance coverage',
    coverageLabel:value=>({domestic:'Domestic',international:'International'} as Record<string,string>)[value]??value
}).ProductUiProvider;
```
Register metadata in product-registry.ts, lazy host in application-workflow-entry.tsx, update the explicit API product enum and affected tests; regenerate configuration. Tenant business title overrides go in tenant.ts; screen layout overrides go in the owning screen metadata. Only create a separate product Nx library and alias when actual custom React implementation requires it. New business fields also require approved data/transport contracts, authoritative backend validation, defaults and confirmation rendering.

<a name="screen-composition--existing-variations-and-guarantees"></a>

### Existing variations and guarantees

| Scope | A101 | A102 |
| --- | --- | --- |
| Common | Contractor, insured, agent, payment, coverage | Corresponding summary |
| Life | Paired product design input; Life coverage | Product design summary |
| Health | Common panels; Health coverage | Common summary |
| Delta-20 Health | Existing scoped replacement of coverage renderer | Common summary |
| Delta-12 Life | Existing tabbed template, reordered sections, AUD defaults | Tabbed review with product design |

The existing structural resolver still validates exceptional scoped operations under the owning screen metadata overrides[].composition. Coverage and common sections cannot be removed; design input/review are required when opted in. Coverage variants are explicitly declared only for actual alternate implementations. No scope may replace a renderer with one not compatible with the selected product. No new arbitrary custom sections or operations are needed for ordinary extensions. Templates independently choose layout and order. Backend policy, required employer input, acknowledgement, review snapshot and submit guard are unchanged.

<a name="screen-composition--eligibility"></a>

### Eligibility

Product metadata may declare optional allowedTenants (exact tenant IDs, no implicit child entitlement). Omission preserves availability across registered tenants; [] disables all. The compiler rejects unknown or duplicate tenant IDs and exports only eligible policy scopes to Spring Boot. Minimal generated TypeScript includes restrictions when present. Workspace selector filters eligibleProducts; context/BFF and server configuration resolvers reject unsupported scopes. Backend independently checks generated scope support and user permissions. Eligibility is not a substitute for user authorization. All existing Life/Health scopes remain eligible.

<a name="screen-composition--verification-and-limits"></a>

### Verification and limits

Core regressions cover standard-plan derivation from minimal metadata, required design slots, scope precedence, alternate coverage, eligibility helper and existing 72-scope/360-screen combinations. Component regressions cover partial input and review extension with common fields retained, existing draft/review isolation and Life/Health layouts. Run pnpm compile:config, pnpm verify:config, pnpm verify:config-boundary, pnpm typecheck, pnpm test:core and full CI. No production latency claim. No real new product or insurer rules introduced; Travel is an illustrative configuration only. Existing generic structural resolver is retained for compatibility; reassess after evidence from additional products. See [ADR-010](../decisions/ADR-010.md).


[ADR-037](../decisions/ADR-037.md) defines one ScreenConfiguration for A101–A105. The resolver returns screenId, template, sharedComponents, commonComponents, dynamicComponents, rules and screenActions. There is no separate resolved components map. Standalone pages also include scope. Section positions preserve ordering across both arrays. Coverage owns summaryFields. Rules separate local presentation, sharedPresentation and events. The workflow checkpoint schema verifies payment consistency and requires a receipt for completion. The composition resolver checks required sections and compatible renderers. The browser renders sections and owns executable actions.

[ADR-039](../decisions/ADR-039.md) consolidates effective scoped presentation onto the owning descriptor. A field, group, embedded button, summary row, section or shared component carries an optional `presentation` object; authored field option pairs and scoped option allowlists are distinct. JSX-owned row/action targets live in their section or action's `elements`; fixed standalone elements are common descriptors. Screen/layout chrome resides in `template.elements`. For example, Delta-12 Life currency has `presentation: { label: "Contract currency", component: "radio", defaultValue: "AUD", options: ["USD", "AUD", "JPY"] }` on its field node. The existing sparse rule files still declare `apply.components` for developer-friendly authoring. Node.js merges once, attaches each selected override to its owner and rejects unowned patches. ScreenRenderer derives one mounted lookup for existing controls and product validation; no second configuration map is transported. Runtime rules still evaluate against live facts; backend constraint exports remain unchanged.

Paired panel extensions may be a static product definition or a pure selector receiving the active tenant/product identity. Both input and review use the same binding, while server policy/validation remains authoritative. Use existing scoped configuration before selecting executable variants; see [ADR-027](../decisions/ADR-027.md).

<a name="screen-composition--shared-top-region-components"></a>

### Shared top-region components

The active screen separately resolves `sharedComponents` (stable `shared.*` identifiers and renderer IDs). These are reusable across screens/workflows, unlike common numbered-screen sections and product/tenant-specific dynamic content. A101–A103 explicitly import the same [shared descriptors](../../app/screens/shared/common/application.ts). Scoped rules may use the same structural operations in `apply.sharedComponents`; the configuration compiler validates compatible renderers for each scope. A104/A105 currently have none. The [top-region renderer](../../app/templates/SharedComponents.tsx) reuses configured order, conditional presentation and ordinary typed React/action hooks; workflow-specific data is projected by [the application model](../../app/journeys/application/model.tsx). Shared components consume current/committed model and explicit authorized results, not other components' private state or a global store. See [ADR-032](../decisions/ADR-032.md) for data contracts, conditions, examples and limitations.
