# A101 — execution walkthrough with inputs and outputs

This developer onboarding and debugging guide traces Information Registration from the authorized Next.js route to the rendered form and the NEXT outcome. It supplements the [application runtime overview](runtime-walkthrough.md), [screen-owned metadata](screen-owned-configuration.md), [screen lifecycle](screen-actions.md) and [conditional flow](conditional-screen-flow.md).

**Example:** `http://localhost:3000/alpha/life/application`, Alpha tenant, Life product, authorized demo user `alice` with English locale. All values below are source-derived examples, not captured runtime logs. Objects marked as excerpts omit unrelated fields, and JSX/component trees are schematic, not browser screenshots. Source code is authoritative.

## Source navigation

All source links below open the respective repository files. Code blocks reproduce relevant source logic with formatting and, where marked, omitted surrounding code. Follow **Next** at each step. Configuration substeps follow actual manager evaluation order on a cache miss: policy → components → composition → templates. Imported metadata is module data, not a series of screen-specific HTTP requests. React rendering, layout and hydration are not a guaranteed serial call stack.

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

**File:** [workspace/apps/portal/app/[tenant]/[product]/application/page.tsx](../workspace/apps/portal/app/%5Btenant%5D/%5Bproduct%5D/application/page.tsx) — `Page()`.

Input: `GET /alpha/life/application`.

**Source — route entry (formatted):**
```tsx
export default async function Page({ params }: {
  params: Promise<{ tenant: string; product: string }>;
}) {
  const { tenant, product } = await params;
  const ctx = await requirePermission(tenant, product, 'application:create');
  return <ApplicationComposition ctx={ctx}
    configuration={resolveApplicationConfiguration(ctx)}/>;
}
```


Output after awaiting params:

```ts
{ tenant: 'alpha', product: 'life' }
```

The page calls `requirePermission(tenant, product, 'application:create')`, then the configuration adapter. The route is shared: A101, A102 and A103 are workflow states, not three separate URLs.

**Next:** [context.ts](../workspace/apps/portal/src/context.ts) → requirePermission.

## 2. Resolve authorized workspace context and shell

**Files:** [context.ts](../workspace/apps/portal/src/context.ts), [workspace/apps/portal/app/[tenant]/[product]/layout.tsx](../workspace/apps/portal/app/%5Btenant%5D/%5Bproduct%5D/layout.tsx), [shell](../workspace/shell/src/index.tsx).

Input: tenant, product, required permission and session cookie. `requireContext()` validates scope, reads the session via `getUser()`, retrieves backend context and checks its identity. `requirePermission()` checks the required permission.

**Supporting files:** [workspace/apps/portal/src/session.ts](../workspace/apps/portal/src/session.ts); [workspace/services/data-access/src/server.ts](../workspace/services/data-access/src/server.ts); [workspace/tenants/catalogue/src/scope.ts](../workspace/tenants/catalogue/src/scope.ts).

**Source — context.ts (formatted excerpt):**
```ts
export async function requirePermission(
  tenant: string, product: string, permission: Permission
) {
  const ctx = await requireContext(tenant, product);
  if (!can(ctx, permission)) notFound();
  return ctx;
}
```
`getUser()` returns a verified demo user or null; `getContext()` calls the backend context endpoint. The scope is checked again against the returned identity.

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

**Next:** [workspace/apps/portal/src/configuration.ts](../workspace/apps/portal/src/configuration.ts) delegates to [workspace/tenants/catalogue/src/manager.ts](../workspace/tenants/catalogue/src/manager.ts). On a cache miss the manager runs its child resolvers below; on a cache hit it returns the immutable snapshot directly.

**Manager entry (source excerpt):**
```ts
const config=Object.freeze({
  scope:Object.freeze({tenantId,productId}),
  ancestry:tenantPath(tenantId),
  policy:resolveTenantPolicy(tenantId,productId),
  components:scopedComponents(scope,APPLICATION_SCREEN_IDS),
  composition:resolveApplicationComposition(scope,tenantPath(tenantId)),
  templates:resolveWorkflowTemplates(tenantId,productId)
});
```
The client-safe application IDs come from [workspace/screens/metadata/identities.ts](../workspace/screens/metadata/identities.ts): `APPLICATION_SCREEN_IDS = ['A101','A102','A103']`. Server metadata references come from [workspace/screens/metadata/catalogue.server.ts](../workspace/screens/metadata/catalogue.server.ts).

## 3. Resolve business policy

**Files:** [hierarchy.ts](../workspace/tenants/catalogue/src/hierarchy.ts), [policy.ts](../workspace/tenants/catalogue/src/configuration/policy.ts), [Life definition](../workspace/tenants/catalogue/src/configuration/products/life/definition.ts), [Alpha tenant](../workspace/tenants/catalogue/src/configuration/tenants/alpha/tenant.ts).

Input: `{tenantId:'alpha', productId:'life'}`, ancestry `['alpha']`. Life declares `businessRules:{coverageOptions:['10m','20m']}, design:true`; Alpha declares its brand. The design flag is a product capability consumed by composition, not a field of EffectivePolicy.

**Source — policy.ts (excerpt):**
```ts
const base = catalogue.products[productId].coverageOptions;
let coverageOptions: readonly string[] = base;
let employerRequired = false;
let submitLabel = 'Submit application';
// ... apply() merges allowed policy changes
for (const id of ancestry) {
  const tenant = catalogue.tenants[id]!;
  if (tenant.brand) brand = { ...brand, ...tenant.brand };
  apply(tenant.settings);
  apply(tenant.products?.[productId]);
}
```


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

**Next:** [component-configuration.ts](../workspace/tenants/catalogue/src/component-configuration.ts) — resolvePresentation.

## 4. Resolve component presentation

**Files:** [component-configuration.ts](../workspace/tenants/catalogue/src/component-configuration.ts), [layers.ts](../workspace/tenants/catalogue/src/configuration/layers.ts), [A101 metadata](../workspace/screens/metadata/A101-information-registration/metadata.server.ts).

Input: scope Alpha/Life, A101, ancestry Alpha and screen-local sparse overrides. The layer builder qualifies local IDs with the screen ID and indexes only that screen's patches. Precedence: common → product → root tenant → root/product → descendant tenant → descendant/product.

**Source — component-configuration.ts (cache-miss body):**
```ts
const ancestry=tenantPath(tenantId);
return resolveComponentConfiguration(
  selectScopedLayers(configurationForScreen(screenId).components,scope,ancestry),
  scope,ancestry
);
```
**Source — A101 metadata (excerpt of Life override):**
```ts
{productId:'life',template:{showProgress:true},components:{
  'field.lifeDesign.course':{component:'radio'},
  'field.lifeDesign.currency':{component:'radio'},
  'section.premium':{columns:2},
  'section.payout':{columns:2}
}}
```
The layer builder converts `field.lifeDesign.currency` into `A101.field.lifeDesign.currency`. The manager repeats component resolution for A102 and A103.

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

**Next:** [composition.ts](../workspace/tenants/catalogue/src/configuration/composition.ts) — resolveApplicationComposition.

## 5. Resolve A101 section composition

**Files:** [identity.ts](../workspace/screens/metadata/A101-information-registration/identity.ts), [metadata.server.ts](../workspace/screens/metadata/A101-information-registration/metadata.server.ts), [application-common.ts](../workspace/screens/metadata/application-common.ts), [composition.ts](../workspace/tenants/catalogue/src/configuration/composition.ts), [composition-contracts.ts](../workspace/tenants/catalogue/src/configuration/composition-contracts.ts).

Input: screen metadata, product definition, ancestry and matching structural patches. A101 declares common required slots, supported templates, configurable IDs, an optional product design slot and product coverage. Life opts into design. Identity is `{id:'A101',key:'registration',name:'Information Registration',folder:'A101-information-registration'}`.

**Source — composition-contracts.ts (excerpt):**
```ts
if(product.design&&def.designSlot){
  const {id,rendererSuffix}=def.designSlot,renderer=productId+rendererSuffix;
  registry[id]=[renderer];
  sections.push({id,renderer});
  required.push(id);
}
const coverage=def.coverage.kind==='product'
  ? 'coverage.'+productId : def.coverage.renderer;
sections.push({id:'coverage',renderer:coverage});
```
**Source — composition.ts (workspace resolver excerpt):**
```ts
const def=standardProductComposition(scope.productId,product,screen);
const overrides=selectScopedLayers(
  configurationForScreen(screen).composition,scope,ancestry
).flatMap<CompositionOperation>(layer=>layer.operations);
return resolveComposition(def.registry,def.base,overrides,def.requiredSections);
```
The generic validation and materialization are in [framework/configuration/src/composition.ts](../framework/configuration/src/composition.ts). For Alpha Life there is no scoped structural replacement.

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

**Next:** [template-configuration.ts](../workspace/tenants/catalogue/src/template-configuration.ts) — resolveScreenTemplate.

## 6. Resolve screen template

**Files:** [template-configuration.ts](../workspace/tenants/catalogue/src/template-configuration.ts), [framework templates.ts](../framework/configuration/src/templates.ts).

Input: Alpha/Life, A101, allowed template IDs and applicable patches. The first supported ID is the default.

**Source — template-configuration.ts (cache-miss body):**
```ts
const ancestry=tenantPath(tenantId);
return resolveTemplateConfiguration(
  selectScopedLayers(configurationForScreen(screenId).templates,scope,ancestry),
  scope,ancestry,screenId,def.ids[0],def.ids,def.sections
);
```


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

**Next:** return to [workspace/tenants/catalogue/src/manager.ts](../workspace/tenants/catalogue/src/manager.ts) and assemble the three resolved templates.

## 7. Assemble the server configuration snapshot

**Files:** [portal configuration adapter](../workspace/apps/portal/src/configuration.ts), [manager.ts](../workspace/tenants/catalogue/src/manager.ts), [snapshot.ts](../workspace/tenants/catalogue/src/snapshot.ts).

Input: authorized scope. Steps 3–6 are the manager's cache-miss evaluation order, not four independent HTTP requests. The manager caches an immutable scope-specific snapshot.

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

**Next:** return to [workspace/apps/portal/app/[tenant]/[product]/application/page.tsx](../workspace/apps/portal/app/%5Btenant%5D/%5Bproduct%5D/application/page.tsx); it passes the resolved snapshot and verified ctx to ApplicationComposition.

## 8. Select the product host

**File:** [application-composition.tsx](../workspace/apps/portal/src/application-composition.tsx).

Input: `{ctx, configuration}`.

```tsx
const Host = hosts[ctx.productId];
return <Host ctx={ctx} configuration={configuration}/>;
```

Output: selected lazy `<Life ctx={ctx} configuration={configuration}/>`. Health is not the selected host.

**Next:** [variants/life.tsx](../workspace/apps/portal/src/variants/life.tsx) default export, created by createProductHost.

## 9. Bind executable product variant

**Files:** [variants/life.tsx](../workspace/apps/portal/src/variants/life.tsx), [variants/shared.tsx](../workspace/apps/portal/src/variants/shared.tsx), [model.tsx](../workspace/screens/application-workflow/src/model.tsx).

Input: Life UI definition and resolved snapshot. `createProductHost()` defines the host; `resolveVariant()` binds resolved policy and section IDs to actual components; `defineApplicationVariant()` compiles the schema. Variant cache can reuse equivalent static metadata.

**Source — variants/life.tsx (excerpt):**
```tsx
export const lifeHost=createProductHost({
  id:'life',title:'Life insurance application',
  coverageTitle:'Life insurance coverage',coverageLabel:lifeCoverageLabel,
  Coverage:LifeCoverage,
  design:{
    input:{label:'Product Design',labelConfigId:'section.productDesign',
      Component:LifeProductDesign},
    review:{label:'Product Design Details',rows:lifeDesignSummary}
  },
  defaults:{lifeDesign:lifeDesignDefaults},validate:lifeApplicationIssues
});
export default lifeHost.ProductHost;
```
**Source — variants/shared.tsx (excerpt):**
```tsx
const renderer=snapshot.composition[SCREEN_IDS.registration]
  .find(section=>section.id==='coverage')?.renderer;
const Coverage=renderer==='coverage.'+definition.id
  ? (definition.Coverage??DefaultCoverage)
  : renderer&&Object.hasOwn(coverageVariants,renderer)
    ? coverageVariants[renderer] : undefined;
if(!Coverage)throw Error('Unregistered coverage renderer: '+renderer);
```
`model.tsx` adds product and configured-field validation to the base Zod schema, then freezes the variant.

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

**Next:** [workspace/screens/application-workflow/src/index.tsx](../workspace/screens/application-workflow/src/index.tsx) — ApplicationWorkflow.

## 10. Initialize the workflow and form

**Files:** [workflow index.tsx](../workspace/screens/application-workflow/src/index.tsx), [workflow.ts](../workspace/screens/application-workflow/src/workflow.ts), [model.tsx](../workspace/screens/application-workflow/src/model.tsx), [sections.tsx](../workspace/screens/application-workflow/src/sections.tsx).

Input: workspace, variant, templates. Outputs:

**Source — workflow index.tsx (formatted excerpt):**
```tsx
const methods=useForm<ApplicationInput>({
  resolver:zodResolver(variant.schema),
  defaultValues:applicationDefaults(variant),
  shouldUnregister:false,shouldFocusError:false
});
const [navigation,setNavigation]=useState(()=>startApplication<ApplicationInput>());
const state=navigation.review;
const [panels,setPanels]=useState(()=>initialPanels(variant));
```
**Source — workflow.ts:**
```ts
export function startApplication<T>():ApplicationNavigation<T> {
  return {review:{step:'registration'},showReceiptDetails:false};
}
```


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

**Next:** [ScreenRuntime.tsx](../framework/client/screen-engine/src/ScreenRuntime.tsx) with registrationDefinition and the current form input.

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

A101 has no additional initialization request: the no-op takes the immediate ready path.

**Source — ScreenRuntime.tsx (excerpt):**
```tsx
const immediate = Object.is(entry.definition.START, noInitialization);
const [state,setState] = useState<StartState<Data>>(() => immediate
  ? {status:'ready', data: noInitialization() as Data}
  : {status:'loading'});
```
On readiness, ScreenContent selects `definition.Component` and renders it with context, input and startData. This does not eliminate the earlier backend authorization/context request. A future required read belongs in a typed START handler; async START gates rendering, supports retry and abort, and must not perform irreversible writes. Ordinary component queries remain independent.

**Next:** [workspace/screens/A101-information-registration/screen.tsx](../workspace/screens/A101-information-registration/screen.tsx) — RegistrationScreen.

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

`materializeComposition()` filters coverage out of the main list and binds registered renderer functions.

**Source — A101 screen.tsx (abridged renderer map):**
```tsx
const sections=materializeComposition(
  variant.composition[SCREEN_IDS.registration].filter(section=>section.id!=='coverage'),
  {
    ...productRenderers,
    contractor:()=>renderPanel('contractor',<Box><CustomerSection/><AddressSection/></Box>),
    insured:()=>renderPanel('insured',<InsuredPersonInformation/>),
    agent:()=>renderPanel('agent',<AgentInformation/>),
    payment:()=>renderPanel('payment',<PaymentSection/>)
  }
);
```
The Box styling and type assertion are omitted here. The generic materializer looks up `renderers[renderer]()` and appends `id`; the screen—not the generic framework—owns these renderer functions. Output (schematic React section items):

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

**Next:** [workspace/screen-templates/src/registry.tsx](../workspace/screen-templates/src/registry.tsx) — WorkflowFrame / WorkflowColumns / WorkflowActions.

## 13. Apply template and render fields

**Files:** [registry.tsx](../workspace/screen-templates/src/registry.tsx), [context.tsx](../workspace/screen-templates/src/context.tsx), [layouts.tsx](../workspace/screen-templates/src/layouts.tsx), [WorkflowLayout.tsx](../workspace/screen-templates/src/WorkflowLayout.tsx), [customer components](../workspace/domains/customer/src/index.tsx), [Life components](../workspace/products/life/src/index.tsx), [design system](../framework/design-system/src/index.tsx).

Input: selected two-column template, materialized sections, coverage aside and form context. Registry selects the workspace renderers. The design system resolves component configuration and renders MUI controls.

**Source — registry.tsx (excerpt):**
```tsx
'registration-two-column':workflow(TwoColumn),
'registration-single-column':workflow(SingleColumn),
'registration-tabbed':workflow(Tabbed,true),
```

```tsx
const Layout=entry.Columns;
return <Box data-template-id={template.templateId||'registration-two-column'}>
  <Layout sections={items} aside={aside} config={config}
    deferInactiveSections={entry.deferInactiveSections}
    revealAll={revealAll} initialSection={initialSection}/>
</Box>;
```
**Where each displayed field originates:**

| Section or field | Actual implementation |
| --- | --- |
| Contractor name, email, address | [customer index.tsx](../workspace/domains/customer/src/index.tsx) — CustomerSection, AddressSection |
| Insured person, agent | [workspace/domains/customer/src/PartySections.tsx](../workspace/domains/customer/src/PartySections.tsx) — InsuredPersonInformation, AgentInformation |
| Payment frequency | [workspace/screens/application-workflow/src/model.tsx](../workspace/screens/application-workflow/src/model.tsx) — PaymentSection |
| Product design and currency | [Life index.tsx](../workspace/products/life/src/index.tsx) — LifeProductDesign, DesignField |
| Coverage card | [sections.tsx](../workspace/screens/application-workflow/src/sections.tsx) — RegistrationPolicy, then LifeCoverage |
| Layout, progress, section and actions | [WorkflowLayout.tsx](../workspace/screen-templates/src/WorkflowLayout.tsx), [layouts.tsx](../workspace/screen-templates/src/layouts.tsx) |
| Input controls and buttons | [framework/design-system/src/index.tsx](../framework/design-system/src/index.tsx) — AppField, AppButton |

**Source — AppField configuration lookup (excerpt):**
```tsx
const config=useComponentPresentation(configId??(props.name?'field.'+props.name:undefined));
const id=useId(), label=config?.label??props.label;
```
`useComponentPresentation()` looks up `configuration[screenId+'.'+id]`. For currency, this is A101.field.lifeDesign.currency → `{component:'radio'}`. A supported select therefore renders MUI RadioGroup rather than TextField; its form value remains unchanged.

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

**Next on user action:** [workspace/screens/A101-information-registration/screen.tsx](../workspace/screens/A101-information-registration/screen.tsx) — NEXT. There is no automatic navigation during screen creation.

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

**Source — A101 screen.tsx (excerpt):**
```tsx
const review = methods.handleSubmit(data => {
  setInvalid(false);
  dispatch({type:'REGISTRATION_COMPLETED',data});
}, () => {
  setPanels({contractor:true,insured:true,agent:true,payment:true});
  setInvalid(true);
});
```
**Source — workflow.ts (excerpt):**
```ts
case 'REGISTRATION_COMPLETED':
  return state.step==='registration'
    ? {review:beginReview(event.data),showReceiptDetails:false}
    : current;
```
`beginReview()` structured-clones and deep-freezes the validated data. On confirmation, the workflow renders [workspace/screens/A102-confirmation/screen.tsx](../workspace/screens/A102-confirmation/screen.tsx).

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

The workspace layout/frame adapters delegate generic rendering to [platform layouts](../framework/screen-templates/src/layouts.tsx) and [platform frames](../framework/screen-templates/src/frames.tsx). The workspace still selects the template ID, orders the business sections and supplies labels, actions and scoped presentation props; the platform does not select A101 or any business destination.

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
| 5 | component-configuration.ts / resolvePresentation | qualified overrides |
| 6 | configuration/composition.ts / resolveApplicationComposition | A101 plan |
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
