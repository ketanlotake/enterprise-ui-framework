# A101 — detailed execution trace

**Audience:** technical leads and developers tracing normal and failure paths. This source-derived example follows the [end-to-end design](../03-system-design.md). Example values are illustrative.

## Detailed chapters

- [A101 — current execution, inputs and outputs](#a101-execution-walkthrough)

<a name="a101-execution-walkthrough"></a>

## A101 — current execution, inputs and outputs

This walkthrough is source-derived for /alpha/life/application. Example values are illustrative, not logs. See [persistence-gated workflow](workflow-and-interactions.md#persistence-gated-workflow) and [ADR-017](../decisions/ADR-017.md), [ADR-019](../decisions/ADR-019.md), [ADR-021](../decisions/ADR-021.md).

<a name="a101-execution-walkthrough--0-function-call-summary"></a>

### 0. Function-call summary

Use these two call trees as the quick reference for tracing the application in an IDE. They show execution and React composition boundaries, not a literal synchronous JavaScript stack. The detailed inputs and outputs are in sections 1–5 below.

<a name="a101-execution-walkthrough--initial-entry--a101"></a>

#### Initial entry — A101

```text
Page()
├── requirePermission()
│   └── resolveAuthorizedContext()
├── toBrowserContext()
├── Promise.all() [configuration + selected UI provider]
│   ├── resolveApplicationEntry() [portal delegates to catalogue]
│   │   ├── Validate scope and read shared ancestry
│   │   └── Promise.all()
│   │       ├── resolveApplicationScreen()
│   │       │   ├── resolveScreenConfiguration(scope, A101)
│   │       │   │   └── loadScreenRules() [shared immutable module indexes]
│   │       │   └── resolveScreenComposition() [shared product base unless overridden]
│   │       └── resolvePolicy()
│   └── loadProductUiProvider() [life / health]
└── TenantProductLayout
    └── ApplicationWorkflowEntry()
        ├── composeApplicationScreen(A101)
        │   └── entries[A101] → RegistrationEntry
        │       └── serializable common/dynamic section descriptors + rules + actions
        └── ProductUiProvider [client boundary]
            └── ApplicationWorkflow
                ├── startApplication()
                └── ApplicationScreenView
                    ├── bindVariant()
                    ├── ScreenRenderer (component and template providers)
                    └── ApplicationVariantProvider
                        └── RegistrationEntry
                            ├── renderRegistrationSections() / prepareSections()
                            ├── useForm()
                            └── ScreenRuntime
                                ├── START: initializeRegistration
                                └── RegistrationScreen
                                    ├── useRegistrationActions()
                                    ├── WorkflowFrame / WorkflowColumns
                                    └── ConfiguredFormTree (common and Life fields)
                                        └── ConditionalPresentation + registered actions
```

<a name="a101-execution-walkthrough--next--transition-from-a101-to-a102"></a>

#### NEXT — transition from A101 to A102

```text
RegistrationScreen (form submit)
└── actions.run("NEXT")
    └── runResult("NEXT")
        └── validateAndContinue() [React Hook Form handleSubmit]
            ├── Validate form with effective variant schema
            ├── Invalid: show errors; remain on A101
            └── dispatch(REGISTRATION_COMPLETED)
                ├── Remember registration panels
                └── ApplicationWorkflow.dispatch()
                    └── persist("NEXT", A102, data)
                        ├── Create/reuse workflow ID and version
                        ├── Retain exact pending operation
                        ├── transitionAction(request)
                        │   └── advanceApplication() [server action]
                        │       ├── Validate origin and input schema
                        │       ├── resolveAuthorizedContext()
                        │       ├── Check application:create
                        │       ├── createRequestContext() [one per request]
                        │       ├── workflowService.executionDomain()
                        │       │   ├── checkRegistration() [one rules load]
                        │       │   ├── chooseDestination(NEXT) [after validation]
                        │       │   └── transitionApplicationServer()
                        │       │       └── Existing supporting API
                        │       ├── Receive committed acknowledgement
                        │       ├── resolveApplicationScreen(A102)
                        │       └── composeApplicationScreen(A102)
                        │           └── entries[A102] → ConfirmationEntry
                        ├── Parse acknowledgement
                        ├── validateCommittedDestination()
                        ├── Update checkpoint and clear pending operation
                        └── Return acknowledged destination + prepared view
                    [dispatch continues after persist succeeds]
                    ├── applicationTransition()
                    │   └── beginReview() [clone and freeze snapshot]
                    └── setJourney()
                        └── ApplicationScreenView (A102) → ScreenRenderer
                            └── ConfirmationEntry
                                └── ScreenRuntime
                                    ├── START (committed snapshot payment)
                                    ├── ConditionalPresentation
                                    └── ConfirmationScreen
```

A definite rejection of a new request leaves A101 editable. An uncertain outcome retains the original pending request and offers explicit retry; no speculative navigation. A102 is mounted only after a matching committed acknowledgement and a prepared view are received.

<a name="a101-execution-walkthrough--source-file-map"></a>

#### Source-file map

Paths are relative to the repository root.

| Stage / function | Source file |
| --- | --- |
| Page | `app/portal/app/[tenant]/[product]/[[...screen]]/page.tsx` → `app/portal/src/screen-pages/application.tsx` |
| requirePermission / resolveAuthorizedContext | `app/portal/src/access/context.ts` |
| Portal configuration entry | `app/portal/src/composition/configuration.ts` |
| resolveApplicationEntry / resolveApplicationScreen | `app/configuration/manager.ts` |
| resolveScreenConfiguration / resolvePresentation | `app/configuration/catalogue/screen-resolver.ts` |
| resolvePolicy / resolveScreenComposition | `app/configuration/catalogue/policy.ts`, `app/configuration/catalogue/composition.ts` |
| TenantProductLayout / ApplicationWorkflowEntry / composeApplicationScreen | `app/portal/src/composition/tenant-product-layout.tsx`, `app/portal/src/composition/application-workflow-entry.tsx`, `app/journeys/application/client/entries.server.tsx` |
| resolveScreenConfiguration / renderRegistrationSections / prepareSections | `app/configuration/catalogue/screen-resolver.ts`, `app/screens/application/A101-information-registration/client/composition.tsx`, `app/templates/prepare-sections.ts` |
| ConfiguredFormTree | `app/templates/ConfiguredFormTree.tsx` |
| ProductUiProvider / bindVariant | `app/portal/src/composition/products/product-ui-provider.tsx` |
| ScreenRenderer | `app/templates/ScreenRenderer.tsx` |
| ApplicationWorkflow / ApplicationScreenView / dispatch / persist | `app/journeys/application/client/ApplicationWorkflow.tsx` |
| startApplication / applicationTransition / beginReview | `app/journeys/application/workflow.ts` |
| RegistrationEntry / RegistrationScreen | `app/screens/application/A101-information-registration/client/screen.tsx` |
| useRegistrationActions | `app/screens/application/A101-information-registration/client/actions.ts` |
| ScreenRuntime / START | `framework/screen-engine/ScreenRuntime.tsx` |
| useScreenActions / run / runResult | `framework/screen-engine/screen-actions.tsx` |
| advanceApplication | `app/portal/src/composition/workflow-action.tsx` |
| workflowService / checkRegistration | `app/portal/src/api/services.ts` |
| transitionApplicationServer | `app/data-access/server.ts` |
| validateCommittedDestination | `framework/screen-engine/workflow-transition.ts` |
| renderConfirmationSections | `app/screens/application/A102-confirmation/client/composition.tsx` |
| ConfirmationEntry / confirmationDefinition.START | `app/screens/application/A102-confirmation/client/screen.tsx` |

The current persisted destinations are fixed A101–A103; scoped branching and nested workflow helpers do not change this execution path. See [dynamic UI interactions](workflow-and-interactions.md#dynamic-ui-interactions) for the distinction between integrated behavior and reusable capabilities.

**Maintenance:** Update these call trees and the file map in the same PR whenever a route, composer, runtime, workflow, or action execution boundary changes. Keep the detailed input/output tables below aligned with the current source; do not duplicate this summary in a separate reference.

<a name="a101-execution-walkthrough--1-authorized-entry-and-active-configuration"></a>

### 1. Authorized entry and active configuration

| File / function | Input | Output |
| --- | --- | --- |
| portal [[...screen]]/page.tsx → screen-pages/application.tsx | URL params alpha/life, path `application` | Finds A101 from its `navigation.path`; the renderer calls requirePermission |
| portal src/access/context.ts — requirePermission / resolveAuthorizedContext | Scope, session | Authorized context; identity, permission and scope verified against existing service |
| portal src/composition/configuration.ts — resolveApplicationEntry | Authorized scope | Timed call to catalogue |
| catalogue/src/manager.ts — resolveApplicationEntry | Scope | Policy, ancestry and A101-only configuration |
| catalogue/src/configuration/screen-resolver.ts — resolveScreenConfiguration | Scope, screen ID | Shared rule references selected in scope precedence; fresh effective configuration |
| catalogue/src/configuration/composition.ts — resolveScreenComposition | Product, A101, selected composition operations | Shared product base or fresh modified slots |

Illustrative context: tenantId=alpha, productId=life, userId=alice, locale=en, permissions=[customer:read, application:create]. The browser receives only toBrowserContext's allowlisted fields. Entry contains {scope, ancestry, policy, screen}; screen contains {screenId: A101, template, sharedComponents, commonComponents, dynamicComponents, rules, screenActions} for Life. A102/A103 are not resolved.

<a name="a101-execution-walkthrough--2-server-composition"></a>

### 2. Server composition

```mermaid
sequenceDiagram
    participant P as Authorized page
    participant A as ApplicationWorkflowEntry
    participant C as composeApplicationScreen
    participant R as screenEntry
    P->>A: ctx + A101 configuration + selected product provider
    A->>C: active screen configuration
    C->>R: screen
    R->>R: select React entry and forward resolved descriptors
    R-->>C: RegistrationEntry(configuration) + coverage renderer
    C-->>A: ApplicationScreenView
    A-->>P: selected ProductUiProvider + initialView + bound server action
```

Files: portal/src/composition/application-workflow-entry.tsx, workflows/application/client/entries.server.tsx, tenants/catalogue/src/configuration/screen-resolver.ts, screen-templates/src/prepare-sections.ts. Product fields are included only where the resolved composition requires them. The A101 client receives serializable commonComponents, dynamicComponents (including child field trees), rules (presentation and events) and screenActions; it creates ordered React sections using renderRegistrationSections and prepareSections. Coverage remains a registered specialized component. The page passes policy.brand to TenantProductLayout so it does not resolve brand twice.

<a name="a101-execution-walkthrough--3-client-entry-and-start"></a>

### 3. Client entry and START

| File / function | Input | Output |
| --- | --- | --- |
| composition/products/life.tsx — lifeUi | Product definition, label and Life design extension | Executable bindings |
| product-ui-provider.tsx — bindVariant | Effective policy, active components, coverage renderer | Variant with scoped options, schema, defaults and product components |
| workflows/application/client/ApplicationWorkflow.tsx — ApplicationWorkflow | Browser workspace, initial view, server action | Registration journey and mounted checkpoint/retry state |
| ApplicationScreenView | Active components and coverage binding | Product variant provider around the selected entry |
| ScreenRenderer | Active descriptor with owned presentation properties | One derived presentation lookup and template providers |
| A101/client/screen.tsx — RegistrationEntry | Serializable section configuration, variant and optional restored draft | React Hook Form methods, panel state, RegistrationInput |
| framework/screen-engine/ScreenRuntime.tsx | Definition, workspace, input | START executes once per mounted entry; A101 START selects a prepared saved model or scoped defaults before form mounting |
| A101/client/composition.tsx | Component descriptors and registered coverage/design bindings | Ordered common and dynamic sections |
| ConfiguredFormTree | Nested field/group/note descriptors, form and component presentation | React Hook Form fields using existing AppField and AppButton |

Initial journey: review.step=registration, showReceiptDetails=false. Example initial form: empty party fields, coverage unset, payment monthly. Alpha Life currency is not preselected; scoped defaults apply in other tenants. No additional initialization API for A101.

<a name="a101-execution-walkthrough--4-next-committed-transition-and-a102-start"></a>

### 4. NEXT, committed transition and A102 START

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

The Next server action is portal/src/composition/workflow-action.tsx. It uses the existing stateless workflowService and typed transport. Valid NEXT from version 0 returns version 1, screenId=A102 and prepared React view. A102 START reads the committed snapshot payment. Browser route remains unchanged. A definite rejection leaves A101 editable; an uncertain result keeps the original pending operation and offers explicit retry. No speculative navigation.

<a name="a101-execution-walkthrough--5-back-edit-and-submit"></a>

### 5. BACK, EDIT and SUBMIT

A102 actions call the same workflow controller. BACK/EDIT waits for a committed A101 acknowledgement; the runtime consumes the committed backend model and edit section; registration START restores its form and mounted panel preferences. SUBMIT requires confirmation and returns a committed receipt; the runtime installs A103 only after matching acknowledgement. A103 START checks receipt. Read-only details use committed VIEW_DETAILS and BACK_TO_COMPLETION. No browser business-data storage; authorized resume by opaque workflow ID retrieves the committed model and screen before START.

For actual verification, inspect the exact revision's core, component, E2E and performance checks. Do not infer speedup from fewer source lines.
