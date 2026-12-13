# A101 — current execution, inputs and outputs

This walkthrough is source-derived for /alpha/life/application. Example values are illustrative, not logs. See [persistence-gated workflow](persistence-gated-workflow.md) and [ADR-017](decisions/ADR-017.md), [ADR-019](decisions/ADR-019.md), [ADR-021](decisions/ADR-021.md).

## 1. Authorized entry and active configuration

| File / function | Input | Output |
| --- | --- | --- |
| portal app/[tenant]/[product]/application/page.tsx | URL params alpha/life | Calls requirePermission |
| portal src/access/context.ts — requirePermission / resolveAuthorizedContext | Scope, session | Authorized context; identity, permission and scope verified against existing service |
| portal src/composition/configuration.ts — resolveApplicationEntry | Authorized scope | Timed call to catalogue |
| catalogue/src/manager.ts — resolveApplicationEntry | Scope | Policy, ancestry and A101-only configuration |
| catalogue/src/configuration/screen-resolver.ts — createScreenResolver | Scope | Indexed component/template layers selected in global, product, parent, child precedence |
| catalogue/src/configuration/composition.ts — resolveScreenComposition | Scope, ancestry, A101 | Validated ordered composition slots |

Illustrative context: tenantId=alpha, productId=life, userId=alice, locale=en, permissions=[customer:read, application:create]. The browser receives only toBrowserContext's allowlisted fields. Entry contains {scope, ancestry, policy, screen}; screen contains {screenId: A101, components, template, composition}. A102/A103 are not resolved.

## 2. Server composition

```mermaid
sequenceDiagram
    participant P as Authorized page
    participant A as ApplicationComposition
    participant C as composeApplicationScreen
    participant R as composeRegistration
    participant S as prepareSections
    P->>A: ctx + A101 configuration
    A->>C: active screen configuration
    C->>R: screen
    R->>S: sections + template + components
    S-->>R: ordered, labeled React slots
    R-->>C: RegistrationEntry + coverage renderer
    C-->>A: ApplicationScreenView
    A-->>P: selected ProductUiProvider + initialView + bound server action
```

Files: portal/src/composition/application-composition.tsx, compose-application-screen.tsx, screens/A101-information-registration/server/compose.tsx, screen-templates/src/prepare-sections.ts. Product fields are included only where the resolved composition requires them. The client receives prepared slots, not the raw composition plan. The page passes policy.brand to WorkspacePage so it does not resolve brand twice.

## 3. Client entry and START

| File / function | Input | Output |
| --- | --- | --- |
| composition/products/life.tsx — lifeUi | Product definition, label and Life design extension | Executable bindings |
| product-ui-provider.tsx — bindVariant | Effective policy, active components, coverage renderer | Variant with scoped options, schema, defaults and product components |
| workflows/application/client/ApplicationWorkflow.tsx — ApplicationWorkflow | Browser workspace, initial view, server action | Registration journey and mounted checkpoint/retry state |
| ApplicationScreenView | Active components and template | Configuration, template and variant providers |
| A101/client/screen.tsx — RegistrationEntry | Prepared sections, variant and optional restored draft | React Hook Form methods, panel state, RegistrationInput |
| framework/client/screen-engine/src/ScreenRuntime.tsx | Definition, workspace, input | START executes once per mounted entry; A101 noInitialization is synchronous |
| A101/client/composition.tsx | Panel, coverage and design bindings | Common party fields, shared StandardCoverage and product-specific design |

Initial journey: review.step=registration, showReceiptDetails=false. Example initial form: empty party fields, coverage unset, payment monthly. Alpha Life currency is not preselected; scoped defaults apply in other tenants. No additional initialization API for A101.

## 4. NEXT, committed transition and A102 START

```mermaid
sequenceDiagram
    actor B as Browser
    participant A as A101 actions
    participant W as ApplicationWorkflow
    participant N as advanceApplication server action
    participant S as Existing supporting service
    B->>A: Next
    A->>A: validate form
    A->>W: REGISTRATION_COMPLETED(data)
    W->>N: workflowId/version/NEXT/data
    N->>N: authorize and validate configured fields
    N->>S: existing transition API
    S-->>N: committed acknowledgement + payment
    N->>N: resolve and compose only A102
    N-->>W: acknowledgement + prepared view
    W->>W: verify identity/version/destination
    W-->>B: install A102 + frozen review snapshot
```

The Next server action is portal/src/composition/workflow-action.tsx. It uses the existing stateless workflowService and typed transport. Valid NEXT from version 0 returns version 1, screenId=A102 and prepared React view. A102 START consumes committed payment. Browser route remains unchanged. A definite rejection leaves A101 editable; an uncertain result keeps the original pending operation and offers explicit retry. No speculative navigation.

## 5. BACK, EDIT and SUBMIT

A102 actions call the same workflow controller. BACK/EDIT waits for a committed A101 acknowledgement; the runtime transfers the immutable snapshot and edit section, then RegistrationEntry restores its form and panels. SUBMIT requires confirmation and returns a committed receipt; the runtime installs A103 only after matching acknowledgement. A103 START checks receipt. Read-only details use committed VIEW_DETAILS and BACK_TO_COMPLETION. No browser business-data storage or refresh recovery.

For actual verification, inspect the exact revision's core, component, E2E and performance checks. Do not infer speedup from fewer source lines.
