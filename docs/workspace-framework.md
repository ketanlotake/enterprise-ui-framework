# Ownership and dependency boundaries

Platform and application development have different responsibilities. See [architecture](architecture.md) for the system map and [developer guide](developer-change-guide.md) for concrete edit recipes.

| Owner | Source | Responsibility |
| --- | --- | --- |
| Platform | framework/core, configuration, client, server, design-system, screen-templates | Generic contracts, scope/cache/merge, START/actions, query runtime, request execution, HTTP transport, UI controls and generic layouts/frames/display primitives |
| Development | workspace/apps/portal, shell, screens, workflows, screen-templates, products, tenants | Business routes, session/access integration, screen metadata, workflow, components, business template compositions, policy and product extensions |
| Shared frontend/backend | workspace/services/data-access, workspace/contracts | Transport, schema and API contract |
| Backend | workspace/backend | Java service and independent authorization, validation and persistence semantics |
| Release/QA | tools, workspace/tests, CI | Verification and delivery; feature owners maintain tests |

## Allowed direction

```text
workspace application / screens / product code
                    ↓
workspace shared business modules
                    ↓
framework generic APIs
```

Framework never imports workspace business IDs or components. The runtime-neutral HTTP transport has a server-only adapter in workspace. Nx/ESLint and layout checks enforce declared boundaries. CODEOWNERS is interim; real team handles and required reviews are repository-administrator work.

## Screen ownership

A101–A103 have separate definitions and one mounted application workflow. A104 and A105 are standalone route views. IDs are globally stable across tenants/products; see [catalogue](screens/README.md). The `screens` root is a foundation Nx project for data-only identity/configuration and the registry. Each numbered screen has a nested `client` feature project. Journey model and pure transitions live under `workflows/application`, with a separate `client` feature project that imports screen views. Screen client projects import only the shared model, not the mounted workflow client. This keeps the Nx graph acyclic without duplicating UI or weakening dependency rules. See [responsibility hierarchy](responsibility-hierarchy.md). All 22 business template IDs, their registry and scoped adapters live in workspace. Platform supplies application-independent layouts, frames, action bars and comparison/timeline display primitives through @framework/screen-templates; callers supply content, labels and presentation values. See [template ownership](screen-templates.md#ownership). Use `#workspace/screen-identities` for stable IDs. Existing @company aliases remain compatible; consult tsconfig.base.json for actual mappings.

## When adding functionality

- Existing screen presentation: edit local metadata.
- New business logic: change the owning screen, product or workflow; extract a shared module only for demonstrated cross-screen use.
- Generic capability: platform review, demonstrate repeated use or mandatory safety need.
- API fields: agree both sides; keep server validation authoritative.
- New screen: allocate next unused ID, run generator, register explicit references, authorize, specify and test. Do not scaffold placeholders for all planned screens.

See [setup](../README.md), [template contract](screen-templates.md), [metadata ownership](screen-owned-configuration.md) and [PR rules](development-workflow.md).
