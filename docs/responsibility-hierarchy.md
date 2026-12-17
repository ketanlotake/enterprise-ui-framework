# Responsibility-based workspace hierarchy

Read [ADR-014](decisions/ADR-014.md) for the decision and [A101 trace](a101-execution-walkthrough.md) for a working example. Platform mechanisms stay in framework; the development team owns the business structure.

## AS-IS → TO-BE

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

## Screen hierarchy and responsibilities

| Responsibility | Owner | Input → output |
| --- | --- | --- |
| Configuration | local configuration.server.ts, catalogue | Scope and descriptors → effective policy, component props, composition plan and template |
| Workflow | workflows/application/workflow.ts | Current state and event → next state |
| Workflow model | workflows/application/model.tsx | Product variant → validation and default data |
| Workflow runtime | client/ApplicationWorkflow.tsx | Committed acknowledgement and prepared view → active view and journey state |
| Draft restoration | ApplicationWorkflow.tsx and A101 client/screen.tsx | Committed BACK → retained snapshot and restored form/panel state |
| Lifecycle | framework screen engine, local screen definition | Screen input + START → ready data or safe failure |
| Composition / hierarchy | client/composition.tsx, workspace templates | Section plan and form/panel state → ordered React elements |
| Screen actions | client/actions.ts | Input and action → local result or typed workflow event |
| UI | client/screen.tsx, domain/product components | Prepared inputs + action/section bindings → screen |

## Dependency graph (build-time)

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

## Developer entry point

Open the numbered screen folder first: configuration for scoped changes, client/screen for lifecycle and UI, composition for sections, actions for operations. For navigation use workflow.ts; for committed transitions and cross-screen draft transfer use ApplicationWorkflow.tsx. A101 owns form restoration. A simple new screen uses the generator and no empty composition/actions files. See tsconfig.base.json for current project-level imports.

Full CI, owner review and comparative production performance checks are required before accepting the refactoring; no speedup is asserted.
