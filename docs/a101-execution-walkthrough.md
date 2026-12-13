# A101 — sequence diagrams, inputs and outputs

For current single-screen configuration resolution and the updated NEXT and BACK persistence gate, see [persistence-gated workflow](persistence-gated-workflow.md); the snapshot and action/navigation diagrams below describe the former eager/local-only flow.

This is a source-derived walkthrough for `/alpha/life/application` (Alpha Life, demo user alice). Outputs are illustrative, not captured runtime logs. React controls actual render scheduling; the protected page owns its authorization and workspace providers. See [responsibility hierarchy](responsibility-hierarchy.md) and [ADR-014](decisions/ADR-014.md).

## 1. Authorized entry

```mermaid
sequenceDiagram
    actor U as Browser
    participant P as page.tsx
    participant C as access/context.ts
    participant S as access/session.ts
    participant B as Backend
    U->>P: /alpha/life/application
    P->>C: requirePermission(alpha, life, application:create)
    C->>C: requireContext -> resolveAuthorizedContext(alpha, life)
    C->>S: getUser()
    S-->>C: alice
    C->>B: getContext(scope, userId)
    B-->>C: AppContext
    C->>C: can(ctx, application:create)
    C-->>P: authorized ctx
```

Source: [route](../workspace/apps/portal/app/%5Btenant%5D/%5Bproduct%5D/application/page.tsx), [context](../workspace/apps/portal/src/access/context.ts), [session](../workspace/apps/portal/src/access/session.ts), [server data-access](../workspace/services/data-access/src/server.ts).

Input: URL params. Output:

```ts
{
    tenantId: 'alpha',
    productId: 'life',
    userId: 'alice',
    locale: 'en',
    permissions: ['customer:read', 'application:create']
}
```

Invalid session or scope stops authorization. The page projects the verified context through toBrowserContext, resolves the journey snapshot, then supplies the scoped theme and providers through composition/workspace-page.tsx. The application reuses snapshot.policy.brand, avoiding a separate policy resolution for branding. No registration form yet.

## 2. Resolve static configuration

```mermaid
sequenceDiagram
    participant P as Page
    participant A as composition/configuration.ts
    participant M as manager.ts
    participant S as screen-resolver.ts
    participant C as composition.ts
    P->>A: resolveApplicationConfiguration(ctx)
    A->>M: resolveApplicationConfiguration(ctx)
    M->>S: createScreenResolver(scope)
    S-->>M: ancestry + scoped resolver
    M->>M: resolvePolicy
    loop A101, A102, A103
        M->>S: resolver.resolve(screenId)
        S-->>M: components + template
    end
    M->>C: resolveApplicationComposition(scope, ancestry)
    C-->>M: A101/A102 plans
    M->>M: Freeze fresh snapshot
    M-->>A: ApplicationConfiguration
    A-->>P: ApplicationConfiguration
```

Sources: [portal adapter](../workspace/apps/portal/src/composition/configuration.ts), [manager](../workspace/tenants/catalogue/src/manager.ts), [screen resolver](../workspace/tenants/catalogue/src/configuration/screen-resolver.ts), [policy](../workspace/tenants/catalogue/src/configuration/policy.ts), [composition](../workspace/tenants/catalogue/src/configuration/composition.ts), [layer indexes](../workspace/tenants/catalogue/src/configuration/layers.ts), [A101 configuration](../workspace/screens/A101-information-registration/configuration.server.ts), [identity assembly](../workspace/screens/registry/identities.ts).

| Call | Input | Output |
| --- | --- | --- |
| createScreenResolver | alpha/life | ancestry [alpha] and scoped resolver |
| resolvePolicy | scope + ancestry | coverageOptions [10m, 20m], employerRequired false, submit label, brand |
| resolver.resolve(A101) | A101 | resolved components + registration-two-column template |
| configurationForScreen | screen ID | indexed sparse layers |
| resolveComponentConfiguration / resolveTemplateConfiguration | selected applicable layers | immutable field map / template |
| resolveApplicationComposition | scope + ancestry | ordered plans for A101 and A102 |

A101 composition output:

```ts
[
    { id: 'section.contractor', renderer: 'contractor' },
    { id: 'section.insured', renderer: 'insured' },
    { id: 'section.agent', renderer: 'agent' },
    { id: 'section.payment', renderer: 'payment' },
    { id: 'section.productFields', renderer: 'life.productFields' },
    { id: 'coverage', renderer: 'coverage.life' }
]
```

Component excerpt: `'A101.field.lifeDesign.currency': { component: 'radio' }`. Template excerpt: `{ templateId: 'registration-two-column', sidebarPosition: 'right', sidebarVisible: true, sectionOrder: [] }`.

Final snapshot (condensed):

```ts
{
    scope: { tenantId: 'alpha', productId: 'life' },
    ancestry: ['alpha'],
    policy: { /* business rules and brand */ },
    components: { /* A101–A103 applicable overrides */ },
    composition: { /* A101 and A102 plans */ },
    templates: { /* A101, A102 and A103 templates */ }
}
```

This is serializable data; no React functions and no separate configuration HTTP request. Standalone resolver calls return fresh results. See [typed configuration](typed-configuration.md).

## 3. Product UI provider

```mermaid
sequenceDiagram
    participant P as Page
    participant A as ApplicationComposition
    participant L as Life module
    participant H as ProductUiProvider
    participant M as model.tsx
    P->>A: ctx + configuration
    A->>L: Load selected life host
    L->>H: createProductUiProvider(definition)
    A->>H: Render selected ProductUiProvider
    H->>H: resolveVariant(ctx, configuration)
    H->>M: defineApplicationVariant(options)
    M-->>H: variant with schema
```

Sources: [application composition](../workspace/apps/portal/src/composition/application-composition.tsx), [Life registration](../workspace/apps/portal/src/composition/products/life.tsx), [product UI provider](../workspace/apps/portal/src/composition/products/product-ui-provider.tsx), [model](../workspace/workflows/application/model.tsx).

The selected host resolves coverage.life to LifeCoverage and supplies the paired LifeProductDesign/lifeDesignSummary, product defaults and validation. Variants are constructed for the current journey. Output: executable variant (component functions, configuration, coverage options and Zod schema). Health is not eagerly rendered.

## 4. Workflow and lifecycle

```mermaid
sequenceDiagram
    participant H as ProductUiProvider
    participant W as ApplicationWorkflow
    participant M as model
    participant N as workflow
    participant R as ScreenRuntime
    H->>W: ctx + variant + templates
    W->>M: applicationDefaults(variant)
    M-->>W: initial ApplicationInput
    W->>W: useForm(schema, defaults)
    W->>N: startApplication()
    N-->>W: step = registration
    W->>W: initialPanels(variant)
    W->>R: registrationDefinition + input
    R->>R: noInitialization()
    Note over R: ready; startData = undefined
    R->>R: ScreenContent
    R-->>W: RegistrationScreen element
```

Sources: [ApplicationWorkflow](../workspace/workflows/application/client/ApplicationWorkflow.tsx), [model](../workspace/workflows/application/model.tsx), [workflow](../workspace/workflows/application/workflow.ts), [panel state](../workspace/workflows/application/sections.ts), [ScreenRuntime](../framework/client/screen-engine/src/ScreenRuntime.tsx).

Initial form: empty party and Life design fields, coverage empty, payment monthly. Alpha has no currency default. Navigation output: `{ review: { step: 'registration' }, showReceiptDetails: false }`. Panels: contractor true, insured/agent/payment false. A101 START is explicitly noInitialization: no extra initial-data backend request.

Output: screen input = form methods, variant, panels, invalid flag, initialSection, dispatch and setters. Context and startData are separate ScreenProps. Form state stays mounted in the workflow when switching screens.

## 5. Screen view and hierarchy

```mermaid
sequenceDiagram
    participant R as ScreenRuntime
    participant S as client/screen.tsx
    participant A as client/actions.ts
    participant C as client/composition.tsx
    participant T as Template registry
    participant D as Design system
    R->>S: RegistrationScreen(input)
    S->>A: useRegistrationActions(input)
    A-->>S: NEXT/CLEAR controller
    S->>C: createRegistrationSections(input)
    C->>C: materializeComposition(plan, renderers)
    C-->>S: main section elements
    S->>T: WorkflowColumns(sections, coverage aside)
    T->>T: orderTemplateSections → TwoColumn
    T->>D: Render fields via domain and product components
    D-->>T: TextField / RadioGroup
```

Sources: [screen](../workspace/screens/A101-information-registration/client/screen.tsx), [actions](../workspace/screens/A101-information-registration/client/actions.ts), [composition](../workspace/screens/A101-information-registration/client/composition.tsx), [generic materializer](../framework/configuration/src/composition.ts), [template registry](../workspace/screen-templates/src/registry.tsx), [layouts](../workspace/screen-templates/src/layouts.tsx), [design system](../framework/design-system/src/index.tsx).

Composition maps contractor to CustomerSection + AddressSection; insured, agent and payment to their shared components; product fields to LifeProductDesign. RegistrationPolicy is the separate coverage aside. Templates determine placement/order; AppField uses scoped component presentation (currency becomes radio). The selected layout may stack at narrow widths.

```text
Information Registration
  main
    Contractor Information
    Insured Person Information
    Agent Information
    Payment Information
    Product Design / Premium / Payout
  aside
    Life insurance application / coverage
  actions
    Clear | Next: Confirmation
```

Output: visible A101, initially empty except configured defaults. NEXT/CLEAR are registered, not executed during render.

## 6. User action and navigation

```mermaid
sequenceDiagram
    actor U as User
    participant S as A101 screen
    participant E as Screen actions
    participant A as A101 actions.ts
    participant W as ApplicationWorkflow
    participant N as workflow.ts
    U->>S: NEXT
    S->>E: run(NEXT)
    E->>A: execute(signal)
    A->>A: review() → schema validation
    alt Invalid
        A->>W: Expand panels and setInvalid(true)
        W-->>U: Stay on A101, show errors
    else Valid
        A->>W: dispatch(REGISTRATION_COMPLETED, data)
        W->>N: applicationTransition(current, event)
        N->>N: beginReview(data)
        N-->>W: confirmation + frozen snapshot
        W-->>U: Mount A102
    end
```

Sources: [A101 actions](../workspace/screens/A101-information-registration/client/actions.ts), [action engine](../framework/client/screen-engine/src/screen-actions.tsx), [workflow](../workspace/workflows/application/workflow.ts), [runtime](../workspace/workflows/application/client/ApplicationWorkflow.tsx), [A102 view](../workspace/screens/A102-confirmation/client/screen.tsx).

Example valid event data (abbreviated): name John Tanaka, coverage 10m, payment annual, plus all required party and Life fields. Workflow creates a structured clone and recursively freezes it. Output: `{ review: { step: 'confirmation', snapshot: validatedData }, showReceiptDetails: false }`. The URL does not change. A102 START returns payment annual; the annual-payment conditional presentation applies. A101 does not submit an application. A102's own [actions](../workspace/screens/A102-confirmation/client/actions.ts) own the submission. BACK/EDIT invokes [restoreRegistration](../workspace/workflows/application/client/workflow-actions.ts) before the pure transition. CLEAR resets current registration values, not the whole application route.

## Debugger checkpoints

| Order | Breakpoint | Inspect |
| --- | --- | --- |
| 1 | access/context.ts requirePermission, resolveAuthorizedContext | Verified scope |
| 2 | manager.ts resolveApplicationConfiguration | Fresh snapshot |
| 3 | screen-resolver.ts createScreenResolver, resolve | Scoped components/template |
| 4 | configuration/composition.ts resolveApplicationComposition | Section plan |
| 5 | product-ui-provider.tsx resolveVariant | Executable variant |
| 6 | ApplicationWorkflow.tsx | Form and navigation |
| 7 | ScreenRuntime.tsx ScreenEntry | START output and ready state |
| 8 | A101/client/screen.tsx RegistrationScreen | Screen input |
| 9 | A101/client/composition.tsx createRegistrationSections | Materialized elements |
| 10 | A101/client/actions.ts useRegistrationActions | Validation callback / event |
| 11 | workflow.ts applicationTransition | Next state |

React may re-render; each resolution performs the applicable merge. Use synthetic test data, not customer data, in debugging. See [runtime/API walkthrough](runtime-walkthrough.md) for the protected submission sequence.

The common WorkflowScreen component inside ApplicationWorkflow owns component/template provider composition and Suspense for every journey step; the generic ScreenRuntime still owns START, cancellation and screen entry. The page-owned provider is recreated when leaving the route; form state remains mounted while moving between A101–A103.
