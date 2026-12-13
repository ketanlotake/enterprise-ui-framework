# A101 — execution walkthrough with inputs and outputs

This developer onboarding and debugging guide traces Information Registration from the authorized Next.js route to the rendered form and the NEXT outcome. It supplements the [application runtime overview](runtime-walkthrough.md), [screen-owned metadata](screen-owned-configuration.md), [screen lifecycle](screen-actions.md) and [conditional flow](conditional-screen-flow.md).

**Example:** `http://localhost:3000/alpha/life/application`, Alpha tenant, Life product, authorized demo user `alice` with English locale. All values below are source-derived examples, not captured runtime logs. Objects marked as excerpts omit unrelated fields, and JSX/component trees are schematic, not browser screenshots. Source code is authoritative.

## Overview

```mermaid
flowchart TD
    A[Next route and layout] --> B[Authorized context]
    B --> C[Server configuration manager]
    C --> D[Policy, screen composition, components, templates]
    D --> E[ApplicationConfiguration snapshot]
    E --> F[ApplicationComposition selects Life host]
    F --> G[Executable ApplicationVariant]
    G --> H[ApplicationWorkflow: form and journey START]
    H --> I[ScreenRuntime: A101 START]
    I --> J[RegistrationScreen]
    J --> K[Template and component renderers]
    K --> L[Browser UI]
    L --> M[NEXT validates form]
    M -->|Valid outcome| N[Workflow selects A102]
    M -->|Invalid| L
```

## 1. Receive the route

**File:** `workspace/apps/portal/app/[tenant]/[product]/application/page.tsx` — `Page()`.

Input: `GET /alpha/life/application`.

Output after awaiting params:

```ts
{ tenant: 'alpha', product: 'life' }
```

The page calls `requirePermission(tenant, product, 'application:create')`, then the configuration adapter. The route is shared: A101, A102 and A103 are workflow states, not three separate URLs.

## 2. Resolve authorized workspace context and shell

**Files:** [context.ts](../workspace/apps/portal/src/context.ts), `workspace/apps/portal/app/[tenant]/[product]/layout.tsx`, [shell](../workspace/shell/src/index.tsx).

Input: tenant, product, required permission and session cookie. `requireContext()` validates scope, reads the session via `getUser()`, retrieves backend context and checks its identity. `requirePermission()` checks the required permission.

Illustrative authorized output:

```ts
{
  tenantId: 'alpha',
  productId: 'life',
  userId: 'alice',
  permissions: ['customer:read', 'application:create'],
  locale: 'en'
}
```

The layout also consumes context and branding and returns `PlatformProviders` (scope-local query client, localization, design provider and shell). Unauthorized or unsupported scopes fail before business UI is constructed; missing session redirects to login. Layout and page rendering may overlap; React cache can reuse context.

## 3. Resolve business policy

**Files:** [hierarchy.ts](../workspace/tenants/catalogue/src/hierarchy.ts), [policy.ts](../workspace/tenants/catalogue/src/configuration/policy.ts), [Life definition](../workspace/tenants/catalogue/src/configuration/products/life/definition.ts), [Alpha tenant](../workspace/tenants/catalogue/src/configuration/tenants/alpha/tenant.ts).

Input: `{tenantId:'alpha', productId:'life'}`, ancestry `['alpha']`. Life declares `businessRules:{coverageOptions:['10m','20m']}, design:true`; Alpha declares its brand. The design flag is a product capability consumed by composition, not a field of EffectivePolicy.

Output of `resolveTenantPolicy()`:

```ts
{
  coverageOptions: ['10m', '20m'],
  employerRequired: false,
  submitLabel: 'Submit application',
  title: undefined,
  brand: {name:'Alpha Assurance', primary:'#2453a6', radius:8}
}
```

## 4. Resolve A101 section composition

**Files:** [identity.ts](../workspace/screens/metadata/A101-information-registration/identity.ts), [metadata.server.ts](../workspace/screens/metadata/A101-information-registration/metadata.server.ts), [application-common.ts](../workspace/screens/metadata/application-common.ts), [composition.ts](../workspace/tenants/catalogue/src/configuration/composition.ts), [composition-contracts.ts](../workspace/tenants/catalogue/src/configuration/composition-contracts.ts).

Input: screen metadata, product definition, ancestry and matching structural patches. A101 declares common required slots, supported templates, configurable IDs, an optional product design slot and product coverage. Life opts into design. Identity is `{id:'A101',key:'registration',name:'Information Registration',folder:'A101-information-registration'}`.

Output of the A101 portion of `resolveApplicationComposition()`:

```ts
[
  {id:'section.contractor', renderer:'contractor'},
  {id:'section.insured', renderer:'insured'},
  {id:'section.agent', renderer:'agent'},
  {id:'section.payment', renderer:'payment'},
  {id:'section.productFields', renderer:'life.productFields'},
  {id:'coverage', renderer:'coverage.life'}
]
```

These are data-only IDs, not React components. The resolver also derives A102's common slots, `section.productDesign` with renderer `life.productDesign` and `coverage.summary`. A103 has no composition entry. Required slots and compatible renderers are validated.

## 5. Resolve component presentation

**Files:** [component-configuration.ts](../workspace/tenants/catalogue/src/component-configuration.ts), [layers.ts](../workspace/tenants/catalogue/src/configuration/layers.ts), [A101 metadata](../workspace/screens/metadata/A101-information-registration/metadata.server.ts).

Input: scope Alpha/Life, A101, ancestry Alpha and screen-local sparse overrides. The layer builder qualifies local IDs with the screen ID and indexes only that screen's patches. Precedence: common → product → root tenant → root/product → descendant tenant → descendant/product.

Output of `resolvePresentation('alpha','life','A101')`:

```ts
{
  'A101.field.lifeDesign.course': {component:'radio'},
  'A101.field.lifeDesign.currency': {component:'radio'},
  'A101.field.lifeDesign.guaranteePeriod': {component:'radio'},
  'A101.field.lifeDesign.rider': {component:'radio'},
  'A101.field.lifeDesign.premiumMethod': {component:'radio'},
  'A101.field.lifeDesign.receiptCurrency': {component:'radio'},
  'A101.section.productDesign': {label:'Product Design'},
  'A101.section.premium': {columns:2},
  'A101.section.payout': {columns:2}
}
```

This sparse object is not a complete form schema. Unspecified properties remain at component defaults. Radio presentation applies to supported controls; it does not change the underlying business value.

## 6. Resolve screen template

**Files:** [template-configuration.ts](../workspace/tenants/catalogue/src/template-configuration.ts), [framework templates.ts](../framework/configuration/src/templates.ts).

Input: Alpha/Life, A101, allowed template IDs and applicable patches. The first supported ID is the default.

Output of `resolveScreenTemplate('alpha','life','A101')`:

```ts
{
  templateId: 'registration-two-column',
  showProgress: true,
  showSubtitle: true,
  sidebarVisible: true,
  sidebarPosition: 'right',
  headerAlign: 'start',
  actionAlign: 'end',
  stickyActions: false,
  density: 'comfortable',
  maxWidth: 1360,
  sectionOrder: []
}
```

An empty sectionOrder preserves normal composition/component order. Responsive layouts can stack at narrow viewport widths.

## 7. Assemble the server configuration snapshot

**Files:** [portal configuration adapter](../workspace/apps/portal/src/configuration.ts), [manager.ts](../workspace/tenants/catalogue/src/manager.ts), [snapshot.ts](../workspace/tenants/catalogue/src/snapshot.ts).

Input: authorized scope. Steps 3–6 are conceptual substeps of the manager, not four independent HTTP requests; actual evaluation follows the manager implementation. The manager caches an immutable scope-specific snapshot.

Output of `resolveApplicationConfiguration(ctx)` (excerpt, symbols represent earlier outputs):

```ts
{
  scope: {tenantId:'alpha', productId:'life'},
  ancestry: ['alpha'],
  policy: effectivePolicy,
  components: resolvedWorkflowComponents,
  composition: {A101: registrationPlan, A102: confirmationPlan},
  templates: {
    A101: registrationTemplate,
    A102: { /* full template */ templateId:'confirmation-two-column' },
    A103: { /* full template */ templateId:'completion-centered' }
  }
}
```

The page returns `<ApplicationComposition ctx={ctx} configuration={configuration}/>`. Only A101–A103 settings are supplied, no unrelated page settings or full server catalogue, no extra configuration API. The snapshot contains no draft customer data or React functions.

## 8. Select the product host

**File:** [application-composition.tsx](../workspace/apps/portal/src/application-composition.tsx).

Input: `{ctx, configuration}`.

```tsx
const Host = hosts[ctx.productId];
return <Host ctx={ctx} configuration={configuration}/>;
```

Output: selected lazy `<Life ctx={ctx} configuration={configuration}/>`. Health is not the selected host.

## 9. Bind executable product variant

**Files:** [variants/life.tsx](../workspace/apps/portal/src/variants/life.tsx), [variants/shared.tsx](../workspace/apps/portal/src/variants/shared.tsx), [model.tsx](../workspace/screens/application-workflow/src/model.tsx).

Input: Life UI definition and resolved snapshot. `createProductHost()` defines the host; `resolveVariant()` binds resolved policy and section IDs to actual components; `defineApplicationVariant()` compiles the schema. Variant cache can reuse equivalent static metadata.

Output — ApplicationVariant (excerpt; function/component names are references, not strings):

```tsx
{
  title: 'Life insurance application',
  coverageTitle: 'Life insurance coverage',
  coverageOptions: ['10m','20m'],
  employerRequired: false,
  Coverage: LifeCoverage,
  Extra: undefined,
  coverageLabel: lifeCoverageLabel,
  composition: resolvedComposition,
  configuration: resolvedComponents,
  design: {
    input: {
      label:'Product Design',
      labelConfigId:'section.productDesign',
      Component: LifeProductDesign
    },
    review: {label:'Product Design Details', rows:lifeDesignSummary}
  },
  panelExtensions: {},
  productDefaults: {lifeDesign:lifeDesignDefaults},
  validateProduct: lifeApplicationIssues,
  submitLabel: 'Submit application',
  schema: compiledZodSchema
}
```

The host returns `<ApplicationWorkflow key={JSON.stringify(scopeKey(ctx))} workspace={ctx} variant={variant} templates={configuration.templates}/>`. The key isolates the mounted workflow by scope.

## 10. Initialize the workflow and form

**Files:** [workflow index.tsx](../workspace/screens/application-workflow/src/index.tsx), [workflow.ts](../workspace/screens/application-workflow/src/workflow.ts), [model.tsx](../workspace/screens/application-workflow/src/model.tsx), [sections.tsx](../workspace/screens/application-workflow/src/sections.tsx).

Input: workspace, variant, templates. Outputs:

```ts
// startApplication()
{review:{step:'registration'}, showReceiptDetails:false}

// applicationDefaults(variant)
{
  name:'', email:'', address:'',
  insuredPersonName:'', agentCode:'',
  coverage:'', employer:'', payment:'monthly',
  lifeDesign:{
    referenceDate:'', course:'', currency:'',
    guaranteePeriod:'', rider:'', premiumMethod:'',
    accumulationRate:'', singlePremium:'', exchangeRate:'',
    crossRate:'', receiptCurrency:'', installments:'', desiredPayment:''
  }
}

// initialPanels(variant)
{contractor:true, insured:false, agent:false, payment:false}
```

Other initial state: `invalid:false`, `initialSection:undefined`. React Hook Form creates one local form with the variant schema, `shouldUnregister:false` and `shouldFocusError:false`. The registration branch returns:

```tsx
<ComponentConfigurationProvider screenId="A101" configuration={variant.configuration}>
  <ScreenTemplateProvider configuration={templates.A101}>
    <ScreenRuntime
      definition={registrationDefinition}
      workspace={workspace}
      input={screenInput}
    />
  </ScreenTemplateProvider>
</ComponentConfigurationProvider>
```

A102/A103 modules can be preloaded when idle, but their START handlers do not run until entry. Form state is not stored in the configuration cache.

## 11. Execute mandatory screen START

**Files:** [ScreenRuntime.tsx](../framework/client/screen-engine/src/ScreenRuntime.tsx), [A101 screen](../workspace/screens/A101-information-registration/screen.tsx).

Input definition:

```tsx
defineScreen({
  id: SCREEN_IDS.registration,
  Component: RegistrationScreen,
  START: noInitialization
})
```

Output:

```ts
context = {
  screenId:'A101',
  instanceId: reactGeneratedId,
  workspace: ctx
};
startData = undefined;
runtimeState = {status:'ready', data:undefined};
```

A101 has no additional initialization request: the no-op takes the immediate ready path. This does not eliminate the earlier backend authorization/context request. A future required read belongs in a typed START handler; async START gates rendering, supports retry and abort, and must not perform irreversible writes. Ordinary component queries remain independent.

## 12. Create the A101 React sections and actions

**File:** [A101 screen.tsx](../workspace/screens/A101-information-registration/screen.tsx) — `RegistrationScreen()`.

Input (schematic):

```tsx
{
  context: screenContext,
  startData: undefined,
  input: {
    methods, variant, panels,
    invalid:false, initialSection:undefined,
    dispatch, openPanel, setInvalid, setPanels
  }
}
```

`materializeComposition()` filters coverage out of the main list and binds registered renderer functions. Output (schematic React section items):

```tsx
[
  {id:'section.contractor', label:'Contractor Information',
   node:<WorkflowSection><CustomerSection/><AddressSection/></WorkflowSection>},
  {id:'section.insured', label:'Insured Person Information',
   node:<WorkflowSection><InsuredPersonInformation/></WorkflowSection>},
  {id:'section.agent', label:'Agent Information',
   node:<WorkflowSection><AgentInformation/></WorkflowSection>},
  {id:'section.payment', label:'Payment Information',
   node:<WorkflowSection><PaymentSection/></WorkflowSection>},
  {id:'section.productFields', label:'Product Design',
   labelConfigId:'section.productDesign', node:<LifeProductDesign/>}
]
```

`useScreenActions()` coordinates NEXT (validation with button loading) and CLEAR (reset defaults and panels, no indicator). Initially `actions.busy === false`.

Output tree (props and form Box omitted for clarity):

```tsx
<WorkflowFrame>
  <FormProvider {...methods}>
    <WorkflowColumns sections={sections} aside={{
      id:'coverage', label:'Coverage',
      node:<RegistrationPolicy control={methods.control} variant={variant}/>
    }}/>
    <WorkflowActions>
      <AppButton>Clear</AppButton>
      <AppButton>Next: Confirmation</AppButton>
    </WorkflowActions>
  </FormProvider>
</WorkflowFrame>
```

## 13. Apply template and render fields

**Files:** [registry.tsx](../workspace/screen-templates/src/registry.tsx), [context.tsx](../workspace/screen-templates/src/context.tsx), [layouts.tsx](../workspace/screen-templates/src/layouts.tsx), [WorkflowLayout.tsx](../workspace/screen-templates/src/WorkflowLayout.tsx), [customer components](../workspace/domains/customer/src/index.tsx), [Life components](../workspace/products/life/src/index.tsx), [design system](../framework/design-system/src/index.tsx).

Input: selected two-column template, materialized sections, coverage aside and form context. Registry selects the workspace renderers. The design system resolves component configuration and renders MUI controls.

Output — schematic component/browser layout, not a screenshot:

```text
Insurance.                           Alpha Assurance
Registration  ->  Confirmation  ->  Completion
Information Registration
+--------------------------------+----------------------+
| Contractor Information (open)  | Life insurance       |
|   Full name, Email, Address    | application          |
| Insured Person (collapsed)     | Selected coverage:   |
| Agent (collapsed)              | Not selected         |
| Payment (collapsed)            | Coverage dropdown    |
| Life Product Design            | 10m / 20m choices     |
|   Date, course, currency, ...  |                      |
+--------------------------------+----------------------+
                                  Clear    Next
```

Alpha does not require employer input. Life-specific field choices and validation live in the product implementation; premium/rate service actions are not functional quote integrations. No application submission occurs during rendering.

## 14. NEXT, validation and transition to A102

**Files:** [A101 screen](../workspace/screens/A101-information-registration/screen.tsx), [model](../workspace/screens/application-workflow/src/model.tsx), [workflow.ts](../workspace/screens/application-workflow/src/workflow.ts).

Input: form values. Example excerpt only (all applicable required Life fields must also be completed):

```ts
{
  name:'Test Customer', email:'customer@example.com',
  address:'Tokyo, Japan', insuredPersonName:'Test Customer',
  agentCode:'AG001', coverage:'20m', payment:'monthly',
  lifeDesign:{currency:'USD', course:'regular' /* other required values */}
}
```

NEXT → React Hook Form → Zod base schema, product validation and configured field constraints → valid or invalid.

Valid output event:

```ts
{type:'REGISTRATION_COMPLETED', data:validatedFormData}
```

Workflow output from `applicationTransition()`:

```ts
{
  review:{step:'confirmation', snapshot:frozenDeepCloneOfValidatedFormData},
  showReceiptDetails:false
}
```

The workflow selects A102, whose own START checks the review prerequisites. Invalid input instead stays on A101, opens all four common panels and sets `invalid:true`. CLEAR resets form and panels. A101 NEXT does not call the application submission API; A102 owns submission and A103 requires a valid receipt. Unconfirmed submission stays on A102.

## Scope variation: same A101, different output

| Scope | Template | Product design | Other differences |
| --- | --- | --- | --- |
| Alpha Life | registration-two-column | Life design | 10m/20m, employer not required |
| Alpha Health | registration-two-column | No Life design | Health coverage |
| Delta Life | registration-single-column | Life design first | Inherited employer requirement; Advisor code label |
| Delta-12 Life | registration-tabbed | Policy Design tab | AUD default, USD/AUD/JPY options, 20m coverage, sticky actions; coverage remains accessible |

The Delta-12 patch belongs to A101 metadata, not a duplicated screen. It changes presentation and defaults; business policy is independently resolved from tenant/product definitions. See the [screen-owned configuration guide](screen-owned-configuration.md).

## Debugging checklist

Start the local backend and portal following the [repository setup](../README.md). Select the authorized demo user and open the example route. Suggested breakpoints and watches:

| Order | File/function | Inspect |
| --- | --- | --- |
| 1 | page.tsx / Page | params |
| 2 | context.ts / requireContext, requirePermission | ctx, permission |
| 3 | manager.ts / resolveApplicationConfiguration | scope, returned snapshot |
| 4 | hierarchy.ts / resolveTenantPolicy; policy.ts / resolvePolicy | coverage, employer, brand |
| 5 | configuration/composition.ts / resolveApplicationComposition | A101 plan |
| 6 | component-configuration.ts / resolvePresentation | qualified overrides |
| 7 | template-configuration.ts / resolveScreenTemplate | templateId, order |
| 8 | application-composition.tsx / ApplicationComposition | selected Host |
| 9 | variants/shared.tsx / resolveVariant; model.tsx / defineApplicationVariant | component refs, schema |
| 10 | workflow index.tsx / ApplicationWorkflow; workflow.ts / startApplication | form defaults, navigation, panels |
| 11 | ScreenRuntime.tsx / ScreenEntry, ScreenContent | screen ID, ready state, startData |
| 12 | A101 screen.tsx / RegistrationScreen | input, sections, actions |
| 13 | Life index.tsx / LifeProductDesign; template registry | field/renderer configuration |
| 14 | A101 NEXT; workflow.ts / applicationTransition | event, snapshot, destination |

Use server-side debugger for authorization/configuration and browser debugger for mounted runtime. Next.js prerender/hydration, memoization, cache hits and Strict Mode can repeat or skip some breakpoint hits. Do not log real customer data, session credentials or sensitive context. These examples are not measured execution timing.

## Change ownership quick reference

| Change | Authoring location |
| --- | --- |
| Screen-specific label, options, order or tenant/product presentation | A101 metadata.server.ts |
| Business policy or product capability | Tenant tenant.ts / product definition.ts |
| Common input field | workspace/domains/customer/src (and contracts/validation as applicable) |
| Life input or validation | workspace/products/life/src |
| A101 entry data or local actions | A101 screen.tsx |
| Next screen or outcome guard | application-workflow/src/workflow.ts |
| Shared business layout | workspace/screen-templates/src |
| Generic runtime or UI primitives | framework/client/screen-engine or framework/design-system |

Configuration = immutable shared metadata; executable variant = reusable component and validation references; workflow/runtime = per-mounted form and navigation state; renderer = actual React UI. Do not put request/user drafts in shared caches or platform business-specific logic in generic framework code.

## Verification

Documentation-only source walkthrough; not a runtime trace, screenshot, benchmark or new behavior. Full application execution and CI are not claimed here. Run `pnpm verify:docs` and required PR checks. When changing the implementation, update examples and this guide alongside the relevant screen specification.
