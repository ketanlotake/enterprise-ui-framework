# UI catalogue — components, templates, branding and workflow

**Audience:** application developers, UX and platform component owners. Stable configurable component IDs, supported screen templates, branding and current demonstration UI. Use alongside the [developer handbook](../05-developer-handbook.md) and [screen specifications](../screens/README.md).

## Detailed chapters

- [Configurable component catalogue](#component-catalogue)
- [Component configuration — current contract](#component-configuration)
- [Workspace-owned screen templates — V1](#screen-templates)
- [Enterprise screen template catalogue and common UI guide](#basic-screen-templates)
- [Central branding and theme](#branding)
- [UI workflow — current design](#ui-workflow)

<a name="component-catalogue"></a>

## Configurable component catalogue

The source of configurable IDs is the owning numbered screen's `configuration.server.ts`, with reused data-only descriptors under `workspace/screens/shared/`. `configuration/component-ids.ts` derives IDs from local descriptors and validates them. IDs below are fully qualified for resolved configuration; author local IDs in screen overrides. A property is effective only when its renderer or validation adapter supports it. Raw MUI children do not automatically become configurable.

| Component ID or pattern | Current adapter |
| --- | --- |
| A101.screen, A102.screen, A103.screen | WorkflowFrame label/description |
| A101.shared.progress, A102.shared.progress, A103.shared.progress | Optional shared ProgressIndicator; label (accessible name), order, visibility; scoped standard/compact renderer; committed milestone state; template showProgress remains a gate (see [ADR-032](../decisions/ADR-032.md)) |
| A101.layout, A102.layout | WorkflowColumns columns (1 or 2) |
| A101.section.contractor / insured / agent / payment | Title, order, initial expanded state |
| A101.section.productFields | Position of product field module |
| A101.section.productDesign / premium / payout | Life group label, order, columns |
| A101.field.name / email / address / insuredPersonName / agentCode / coverage / employer / payment | Named AppField labels/help; applicable constraints, defaults and select/radio |
| A101.field.lifeDesign.* | All 13 Life fields; see [Life specification](../products/life.md) |
| A101.action.useContractorName | Optional field action; copies a nonblank contractor name into the editable insured person field |
| A101.action.clear / next | Label and button variant; clear optional, next protected |
| A101.action.resetDesign / ttm / crossRate / calculatePremium | Label, variant, optional visibility; external actions remain disabled |
| A101.card.policy, A102.card.policy, A103.card.policy | Policy card title/description |
| A102.section.contractor / insured / agent / payment / productDesign | Title and ordering; edit labels via section ID + .edit |
| A102.row.name / email / address / insuredPersonName / agentCode / payment / lifeDesign.* | Summary label/order when stable ID supplied |
| A102.field.confirmed | Acknowledgement label; mandatory gating preserved |
| A102.action.back / submit / editProduct / backToCompletion | Action label/variant |
| A103.message.success | Success label and description |
| A103.action.details | Receipt detail action label/variant |
| A104.screen / section.workspace | Dashboard title and section title |
| A105.screen / field.filter | Search screen title and filter label/help |
| A105.column.name / column.email | Column label/order; email can be hidden, name protected |

<a name="component-catalogue--inheritance-and-rules"></a>

### Inheritance and rules
Framework defaults → product → parent tenant → parent+product → child tenant → child+product, recursively. Merge properties; inherited required/option/numeric restrictions cannot be weakened. Options intersect and controls cannot invent product choices. Required actions cannot be hidden. Read-only requires a configured default; actual constraints are also checked by the Next.js service and Spring Boot. Business eligibility and authoritative insurer data remain separate.

Example Delta-12 Life uses radio currency with AUD default and Contract currency label. Delta's Advisor code label is inherited. These examples are not approved insurer rules. Arbitrary component replacement still requires a registered adapter; the [screen composition resolver](screen-configuration.md#screen-composition) selects allowlisted coverage renderers and workflow sections.

When introducing a new ID or property, update the catalogue, implementation and relevant tests together.

Screen-wide layout configuration is independent of component configuration: see [workspace screen templates](#screen-templates). The legacy A101/A102 layout.columns=1 still maps the two-column renderer to stacked content.

---

<a name="component-configuration"></a>

## Component configuration — current contract

<a name="component-configuration--source-and-resolution"></a>

### Source and resolution

Author screen-specific component properties in `workspace/screens/<screen>/configuration.server.ts`, under sparse `overrides[].components`. Tenant definitions own business policy/branding; product definitions own capabilities and coverage. Do not place presentation patches in those files.

Example A101 local patch (from the Delta-12 Life scope):

```ts
{tenantId:'delta-12',productId:'life',
 components:{'field.lifeDesign.currency':{
   label:'Contract currency',component:'radio',
   defaultValue:'AUD',options:['USD','AUD','JPY']
 }}}
```

The layer builder qualifies the ID as A101.field.lifeDesign.currency. Merge order is common → product → each ancestor tenant → ancestor/product. Resolved snapshots are immutable and scoped. See [typed configuration](screen-configuration.md#typed-configuration).

<a name="component-configuration--supported-behavior"></a>

### Supported behavior

| Category | Examples / boundaries |
| --- | --- |
| Presentation | label, description, supported variants, columns, order, initial expansion |
| Controls | Registered select/radio adapters; raw MUI internals are not automatically configurable |
| Optional visibility | Only explicitly opted-in optional controls; required fields/actions protected |
| Defaults and constraints | Supported choices, required additions, read-only with default, numeric/length limits and precision |
| Structure | Registered screen composition and templates; no arbitrary executable configuration |
| Events | Typed rules.events bindings for supported interactions and registered screen-local actions. Enabled attached buttons require onClick; disabled unconnected buttons may omit it. |

Inherited constraints cannot be weakened; options must remain compatible with product rules. BFF and Java validate configured restrictions, but full business/insurer validation parity remains open. New IDs/properties require a consuming renderer or validation adapter and tests. See [component catalogue](#component-catalogue).

<a name="component-configuration--live-presentation"></a>

### Live presentation

Use local ConditionalPresentation for typed START/query/form facts. UI-only patches can change label, description, order, columns, variant, disabled and explicitly optional visibility; they cannot change authoritative required/options/default constraints, enable statically disabled controls, or grant access. See [conditional flow](workflow-and-interactions.md#conditional-screen-flow).

Run `pnpm compile:config`, `pnpm verify:config`, typecheck and relevant tests for changes; commit generated outputs only if changed.

---

<a name="screen-templates"></a>

## Workspace-owned screen templates — V1

Status: current V1 demo contract; configuration examples are provisional UI settings, not final business approval.

<a name="screen-templates--ownership"></a>

### Ownership
Platform owns the generic scoped resolver (`framework/configuration/src/templates.ts`), rendering runtime, design system and application-independent layout and display primitives in `framework/screen-templates/src`. Development owns all 22 business template IDs, slot contracts, scoped configuration/provider and the renderer registry in `workspace/screen-templates/src`. The workspace adapters in layouts.tsx, pages.tsx, basic-pages.tsx and WorkflowLayout.tsx compose platform primitives; workflow-specific icons, section edit/expansion policy, policy card and summary mapping remain workspace-owned. The compatibility alias @company/screen-templates points to workspace; use @workspace/screen-templates for business templates and @framework/screen-templates for generic primitives. Framework must never import workspace.

Template IDs and sparse scoped settings are authored in each screen's [local metadata](screen-configuration.md#screen-owned-configuration). [screen-resolver.ts](../../workspace/tenants/catalogue/src/configuration/screen-resolver.ts) selects scoped rules and resolves allowed template IDs and properties; its template resolution is stateless and shares only immutable authored fragments. The workspace registry binds IDs to executable React renderers. Arbitrary executable configuration and unregistered IDs are rejected.

<a name="screen-templates--platform-primitive-api"></a>

### Platform primitive API

| Primitive | Inputs / responsibility | Workspace consumer |
| --- | --- | --- |
| [SingleColumn, TwoColumn, SplitPanel](../../framework/screen-templates/src/layouts.tsx) | main, aside, position, sideBySide, asideFirst, optional weight and gap; preserve keyed slots | Workflow, search and basic split patterns |
| TabbedLayout | items, accessible label, initialId, deferInactive, revealAll; local tab state | Workflow tab adapter |
| ResponsiveGrid, CenteredLayout, LayoutPanel | Responsive arrangement, width, density and overflow | Selection, reports, completion and basic panels |
| [PageFrame, StepFrame, ActionBar](../../framework/screen-templates/src/frames.tsx) | Caller-resolved title, layout values, steps, progress label and action content | All page and workflow frames |
| [ComparisonTable, Timeline](../../framework/screen-templates/src/display.tsx) | Caller-supplied rows/columns, labels or entries | Comparison and history templates |
| [FormSection, LoadingState, ErrorState](../../framework/screen-templates/src/index.tsx) | Generic section/status UI | Business screens |

The platform does not resolve business template IDs, choose screens, read workspace metadata or infer whether a section/action is mandatory. Workspace computes slot order and reveal policy from the resolved scope configuration; platform only renders the supplied contract. No changes to the 22 IDs, screen metadata, generated configuration, actions or navigation.

<a name="screen-templates--resolution"></a>

### Resolution
Base defaults → common configuration → product → parent tenant → parent+product → child tenant → child+product (repeat root-to-leaf). Later applicable explicit properties override earlier ones. Unknown scope, duplicate scope, invalid screen/renderer/property, duplicate or unknown section IDs and invalid width fail resolution. Cache key contains V1 catalogue label, tenant, product and screen ID. Metadata is immutable; each mounted tab/accordion/form state remains local. Version stays V1.

| Screen | Registered IDs |
| --- | --- |
| A101 | registration-two-column, registration-single-column, registration-tabbed |
| A102 | confirmation-two-column, confirmation-single-column, confirmation-tabbed |
| A103 | completion-centered, completion-wide |
| A104 | dashboard-standard, dashboard-compact |
| A105 | search-stacked, search-side-filter |

<a name="screen-templates--reusable-templates-for-future-numbered-screens"></a>

### Reusable templates for future numbered screens

The workspace also registers ten additional patterns: details-standard, master-detail, selection-grid, documents-standard, decision-review, work-queue, comparison-table, history-timeline, report-standard and administration-split. They are available via BasicScreenTemplate with typed slots, but deliberately not assigned to any current numbered screen. See the [common enterprise screen catalogue and UI guide](#basic-screen-templates) for all 22 template IDs, source paths, input/output contracts, usage, controls and Storybook previews. Declare the compatible ID in the owning screen metadata when a real screen is added. No generated registry or placeholder route is required.

<a name="screen-templates--supported-properties"></a>

### Supported properties

| Property | Values / default | Applied to |
| --- | --- | --- |
| templateId | Screen-specific registered ID | All screens |
| showProgress | Boolean / true | A101–A103 |
| showSubtitle | Boolean / true | A101–A103 |
| headerAlign | start / center | All |
| sidebarVisible | Boolean / true | A101/A102, side-filter search and basic split layouts; false stacks content without discarding it |
| sidebarPosition | left / right / top / bottom; right default | Workflow columns/tab ordering, side-filter search and basic split layouts; single-column maps left/top to above and right/bottom to below |
| sectionOrder | Partial unique registered ID list / empty | A101/A102; listed slots first, remainder sorted by component-level order then resolved composition order |
| actionAlign | start / center / end; end default | A101/A102 workflow actions |
| stickyActions | Boolean / false | A101/A102 workflow actions |
| density | comfortable / compact | Workflow sections, completion, dashboard/search and basic layout spacing |
| maxWidth | Integer 320–1920 CSS pixels; 1360 default | All screen frames; centered completion also caps at 660 |

No config can remove a required field or action. Sidebar contains coverage/employer inputs in registration; hiding the *separate sidebar* moves content into an inline panel or Coverage tab, never discards it. Tabbed registration replaces accordion toggles within the active panel. Visited tab panels remain mounted; unvisited registration tabs may defer mounting until selected; invalid review expands every panel and common accordion in applicable layouts; edit returns to the corresponding registration section (including Coverage). The confirmation checkbox, immutable review snapshot, server permissions, tenant constraints and submission guard are unchanged. Responsive layouts stack on narrow screens. Template order is independent of existing field/row component configuration; it does not reorder individual fields inside a group.

<a name="screen-templates--current-demonstration"></a>

### Current demonstration

| Scope | A101 | A102 | A103 | A104 | A105 |
| --- | --- | --- | --- | --- | --- |
| Alpha Life / Health | Two-column | Two-column | Centered | Standard | Stacked |
| Delta (all products) | Single-column | Single-column | Centered | Compact | Side filter |
| Delta-13 Life | Single-column, product fields first | Single-column | Centered | Compact | Side filter |
| Delta-12 Health | Single-column | Single-column | Wide | Compact | Side filter |
| Delta-12 Life | Tabs; sticky actions | Tabs | Wide | Compact | Side filter |

Example Delta-12 Life settings (excerpt from A101 metadata overrides):
```typescript
{
  tenantId: 'delta-12',
  productId: 'life',
  template: {
    templateId: 'registration-tabbed',
    sidebarVisible: false,
    sectionOrder: ['section.contractor','section.insured','section.productFields','section.payment','section.agent'],
    stickyActions: true
  }
}
```
Retain all other properties in the existing matching override.
A101 order keys: section.contractor, section.insured, section.agent, section.payment, section.productFields. A102 uses section.productDesign instead of section.productFields. Product-only sections appear only when selected by the [server-resolved composition](screen-configuration.md#screen-composition); absent slots are not fabricated. Coverage remains a protected, separate named slot. The example includes a Coverage tab rather than hiding mandatory inputs.

<a name="screen-templates--developer-workflow"></a>

### Developer workflow
1. Identify stable screen ID and scope; choose registered template ID and edit the owning screen's metadata.server.ts override; compile and check generated outputs. No new tenant-specific screen copy.
2. For a new renderer, implement typed frame/layout/action/page/body slots in workspace, register ID in registry.tsx and the owning screen's allowed template IDs when a real numbered screen uses it, and verify compatible screen kinds. Add tests proving every required slot renders once, preserves state and can be accessed after errors.
3. Update screen and template specs, ADR if needed, change journal and test evidence. Use feature/templates/<task> or the appropriate scope, PR, required CI and owner review. Do not change version.
4. For new screens, add template definition, catalogue entry, authorized route, and numbered spec.

Tests: core resolution across 36 tenants × 2 products × 5 screens (360 combinations), precedence, invalid IDs, duplicate scopes and mandatory slot ordering; React tests for registered ID agreement, scoped radio, tab-state preservation and invalid coverage visibility; Playwright tablet/phone test across Alpha, Delta-13 and Delta-12 and tabbed Life review/edit/submit-once flow. Exact results belong in the revision's CI and [verification report](../../VERIFICATION.md). This is not a production insurer workflow or visual acceptance signoff.

Configuration source of truth is now modular TypeScript, with direct in-memory indexes. See [typed configuration and design flow](screen-configuration.md#typed-configuration). Template resolution occurs on the server and route-specific snapshots are passed into client screens.

Template layouts consume explicit aside section metadata and a registered deferral capability. Tabbed rendering supplies section expansion context rather than comparing a template ID in each section. The shared top region renders the independent ProgressIndicator using explicit milestone statuses derived from workflow state; existing StepFrame step/steps props are retained for legacy callers. See [ADR-032](../decisions/ADR-032.md). section aliases are supplied by the renderer registration, not special-cased by the template.

---

<a name="basic-screen-templates"></a>

## Enterprise screen template catalogue and common UI guide

**Scope:** one common developer/BSA reference for all registered screen templates and shared enterprise controls. V1 demo implementation; UI layouts and controls are not business approval, production integrations or new numbered screens. Five numbered screens (A101–A105) currently use 12 original IDs; 10 additional reusable patterns bring the registry to 22 IDs across 15 categories. Edit/update reuses the registration pattern. A106 onwards is allocated only when a real business screen is specified.

<a name="basic-screen-templates--1-choose-a-template"></a>

### 1. Choose a template

| Category | Template IDs | Required content / inputs | Output / use | Source |
| --- | --- | --- | --- | --- |
| Registration / edit | registration-two-column, registration-single-column, registration-tabbed | Frame title, steps, step, subtitle, ordered section nodes, aside, actions | Input form / update form | [A101](../screens/A101.md), [layouts](../../workspace/screen-templates/src/layouts.tsx) |
| Confirmation | confirmation-two-column, confirmation-single-column, confirmation-tabbed | Same frame and layout slots; caller-supplied reviewed snapshot and controls | Read-only review / edit / submit | [A102](../screens/A102.md), [workflow frame](../../workspace/screen-templates/src/WorkflowLayout.tsx) |
| Completion | completion-centered, completion-wide | Frame and result children | Success/receipt/details | [A103](../screens/A103.md), [pages](../../workspace/screen-templates/src/pages.tsx) |
| Dashboard | dashboard-standard, dashboard-compact | title, children; optional actions | Workspace overview, cards | [A104](../screens/A104.md), [pages](../../workspace/screen-templates/src/pages.tsx) |
| Search / list | search-stacked, search-side-filter | title, filters, result children | Search results / table | [A105](../screens/A105.md), [pages](../../workspace/screen-templates/src/pages.tsx) |
| Details | details-standard | children; optional summary | Customer/policy details | [basic-pages](../../workspace/screen-templates/src/basic-pages.tsx) |
| Master–detail | master-detail | list, detail | Selected record and details | same |
| Selection | selection-grid | items (stable id, React node); optional filters, empty | Product/plan choices | same |
| Documents | documents-standard | documents; optional upload | Attachments and file area | same |
| Approval / decision | decision-review | review, decision | Review and decision controls | same |
| Work queue | work-queue | filters, results; optional bulkActions | Pending task list | same |
| Comparison | comparison-table | columns (id, label), rows (id, label, cells by column ID); optional filters, empty | Semantic side-by-side comparison table | same |
| Timeline / history | history-timeline | entries (id, title; optional time, description); optional filters, empty | Ordered event list | same |
| Analytics / report | report-standard | content; optional filters, metrics (id, node) | Metrics, chart/table and export action area | same |
| Administration | administration-split | settings; optional navigation | Categorized settings | same |

All basic patterns use BasicScreenTemplate with a discriminated kind and title, plus optional header actions. Exact required slots are compile-time checked; incompatible resolved IDs fail explicitly. The template produces React UI, never a business outcome or HTTP request.

<a name="basic-screen-templates--2-layout-responsive-behavior-and-scope"></a>

### 2. Layout, responsive behavior and scope

- Single/two-column/tabbed workflows use the existing registered layout primitives. The initial tab may defer unvisited registration content; workflow defaults and validation remain parent-owned.
- Details, master–detail, documents, decision and administration use split panels that stack on narrow widths. sidebarVisible:false stacks content; it does not remove a slot. Left/top orders the secondary panel first. Local keyed panel identity is retained during reordering.
- Selection and report metrics use responsive grids (one column at narrow widths, two at small tablet widths and three at medium widths). Comparison is horizontally scrollable with row/column headers; history is an ordered list in caller-supplied order. Queue and report content panels support horizontal overflow.
- All page patterns respect density, header alignment and maxWidth through the shared frame. Workflow progress, sectionOrder and sticky workflow actions apply to their existing supported workflow renderers only.
- Scope configuration comes from local screen metadata; server resolves common → product → ancestor tenant → ancestor/product → descendant tenant → descendant/product. Use [configuration contract](#screen-templates) for exact supported values, precedence, and validation. Template selection changes appearance, not access rights, field constraints or required actions.

<a name="basic-screen-templates--3-implementation-and-file-map"></a>

### 3. Implementation and file map

| File | Responsibility |
| --- | --- |
| [registry.tsx](../../workspace/screen-templates/src/registry.tsx) | Registered IDs and compatible template entrypoints |
| [basic-pages.tsx](../../workspace/screen-templates/src/basic-pages.tsx) | Typed basic business slot contracts; composes platform layouts and display primitives |
| [layouts.tsx](../../workspace/screen-templates/src/layouts.tsx) | Workspace workflow layout adapters; provide aside order, tab labels and reveal policy |
| [pages.tsx](../../workspace/screen-templates/src/pages.tsx) | Workspace page/search/completion adapters; supply resolved labels and settings |
| [WorkflowLayout.tsx](../../workspace/screen-templates/src/WorkflowLayout.tsx) | Workflow frame/action adapters, business sections, policy card and summary mapping |
| [context.tsx](../../workspace/screen-templates/src/context.tsx) | ScreenTemplateProvider, resolved settings |
| [index.tsx](../../workspace/screen-templates/src/index.tsx) | Public workspace exports |
| [framework design-system controls](../../framework/design-system/src/enterprise-controls.tsx) | Business-independent interaction primitives |
| [framework screen primitives](../../framework/screen-templates/src/index.tsx) | FormSection, LoadingState, ErrorState and generic layouts, frames, action bar and display components |
| [platform layouts](../../framework/screen-templates/src/layouts.tsx), [frames](../../framework/screen-templates/src/frames.tsx), [display](../../framework/screen-templates/src/display.tsx) | Application-independent rendering; explicit props, no workspace imports |
| [platform layout tests](../../workspace/tests/platform-layouts.vitest.tsx) | Direct generic API tests for slot order/state, tabs, focus, actions and display |
| [basic template stories](../../workspace/screen-templates/src/basic-pages.stories.tsx), [existing template stories](../../workspace/screen-templates/src/existing-pages.stories.tsx) | All 22 IDs and a stacked variant |
| [enterprise control stories](../../framework/design-system/src/enterprise-controls.stories.tsx) | Interactive examples with synthetic data |
| [template tests](../../workspace/tests/basic-templates.vitest.tsx), [control tests](../../workspace/tests/enterprise-controls.vitest.tsx) | Slot preservation, data display, controlled actions, validation and UI state |

Platform owns generic UI controls, layout/frame/display primitives and lifecycle; development owns business templates, the 22 registered IDs, scope provider, screen metadata, START, queries, navigation and backend integrations. See [platform primitive API](#screen-templates--platform-primitive-api). Do not move business IDs into framework. No new package, runtime template engine or generated registry.

<a name="basic-screen-templates--4-common-enterprise-ui-controls"></a>

### 4. Common enterprise UI controls

Import these from @framework/design-system (existing @company/design-system alias also works). These primitives are controlled by the screen. They are not automatically configured by arbitrary metadata keys; use local typed React props or existing registered AppField/AppButton configuration.

| Control | Inputs | Outputs / behavior |
| --- | --- | --- |
| ConfirmationDialog | open, title, message, onConfirm, onCancel, optional busy and labels | Invokes caller only on interaction; busy prevents dismiss/confirm controls |
| ModalForm | open, title, children, onSubmit, onCancel, busy | Native form event, no auto-save; do not nest forms |
| SideDrawer | open, title, children, onClose, optional anchor | Accessible modal side panel; caller owns selected record |
| AppNotification | open, message, severity, onClose, optional durationMs | Snackbar; warning/error persist by default |
| EmptyState | message, optional action | Neutral no-data content |
| EnterpriseTable | label, typed columns, rows, rowId, optional sort, onSortChange, pagination, busy, empty | Semantic table, sort and page callbacks; caller fetches/sorts/pages actual rows |
| FilePicker | label, files, onChange, maxFiles, maxBytes, accept, optional onPreview | Local file selection/removal; rejects whole invalid batch; preview callback only |
| LocalImagePreview | File, alt | Local raster preview; object URL revoked on change/unmount; no SVG/HTML/PDF embedding |
| useUnsavedChangesWarning | dirty boolean | Browser reload/close warning while dirty; no automatic in-app route interception |
| SessionExpiredDialog | open, message/title, onSignIn | Caller-triggered session-expired message and sign-in action; no authentication logic |

The existing loading/error/START retry, form validation, accordion/tabs, progress and conditional presentation remain unchanged. Use real screen/backend authorization, server-side validation, duplicate-write protection and confirmed outcomes. The UI wrappers do not grant permission, perform upload, issue a signature, renew tokens, or make a mutation safe.

For file handling, MIME/extension checks are client UX only; server must verify content, size, authorization, malware scanning, safe storage and download, and tenant boundaries. Local raster preview never uploads files. For other document types use an approved authorized preview/download integration. Session owner decides expiry, reauthentication, data disposal and recovery; avoid storing drafts in localStorage. In-app Back/Next/links must explicitly guard dirty state using ConfirmationDialog or the approved navigation policy. Browser beforeunload has browser-dependent behavior and is not guaranteed on mobile. Electronic signatures require approved legal/business contracts, identity and audit; not implemented.

<a name="basic-screen-templates--5-developer-recipe--new-numbered-screen"></a>

### 5. Developer recipe — new numbered screen

1. Confirm business purpose, required permissions, fields, action outcomes and actual API contract; use the [screen specification](../screens/template.md).
2. Allocate next unused A-number via generator and create local identity/metadata. Declare a compatible template literal and sparse scoped overrides.
3. Author executable screen with mandatory START, pass resolved page configuration into ComponentConfigurationProvider and ScreenTemplateProvider, render via ScreenRuntime. Use actual authorized data and emit typed workflow outcomes.
4. Choose the correct entrypoint (WorkflowFrame/Columns/Actions, CompletionBody, PageTemplate, SearchListTemplate, BasicScreenTemplate). Add only actual new configurable IDs.
5. Test all required slots, scope inheritance, access, data loading and action/error behavior; verify iPad portrait/landscape and desktop. See [developer guide](../05-developer-handbook.md#developer-change-guide).

Example local metadata excerpt (not a registered new screen):

```ts
templates: ['details-standard'] as const,
overrides: [
    {tenantId:'delta-12',productId:'life',
     template:{sidebarVisible:false,density:'compact'}}
]
```

Example details body (sample props only):

```tsx
<BasicScreenTemplate kind="details" title="Record details"
    actions={<button type="button" onClick={onBack}>Back</button>}
    summary={<p>{record.status}</p>}>
    <p>{record.reference}</p>
</BasicScreenTemplate>
```

Other basic entrypoints (illustrative caller-owned nodes/data):

```tsx
<BasicScreenTemplate kind="master-detail" title="Records" list={recordList} detail={selectedDetail}/>
<BasicScreenTemplate kind="selection" title="Choose" items={choiceCards} filters={filters}/>
<BasicScreenTemplate kind="documents" title="Documents" documents={documentList} upload={fileSelection}/>
<BasicScreenTemplate kind="decision" title="Review" review={summary} decision={decisionActions}/>
<BasicScreenTemplate kind="work-queue" title="Tasks" filters={filters} results={table} bulkActions={bulkActions}/>
<BasicScreenTemplate kind="comparison" title="Compare" columns={[{id:'a',label:'Option A'}]}
    rows={[{id:'cost',label:'Cost',cells:{a:'Example amount'}}]}/>
<BasicScreenTemplate kind="history" title="History" entries={[{id:'1',title:'Created',time:'Example date'}]}/>
<BasicScreenTemplate kind="report" title="Report" filters={filters} metrics={metricCards} content={reportBody}/>
<BasicScreenTemplate kind="administration" title="Settings" navigation={categories} settings={settingsForm}/>
```

Controlled table example:

```tsx
<EnterpriseTable label="Records" rows={pageRows} rowId={row=>row.id}
    columns={[{id:'name',label:'Name',sortable:true,render:row=>row.name}]}
    sort={sort} onSortChange={setSort}
    pagination={{page,pageSize,total,onPageChange:setPage}}/>
```

Page is zero-based. The caller handles sort/page requests and resets the page as appropriate; supply valid totals and approved page sizes. Stable unique IDs identify columns, rows, items and events. Template layout never changes business data.

<a name="basic-screen-templates--6-preview-and-verify"></a>

### 6. Preview and verify

Run `pnpm storybook`, then http://localhost:6006:
- Workspace / Existing screen templates — 12 original IDs.
- Workspace / Basic screen templates — 10 new IDs and stacked decision example.
- Framework / Enterprise controls — dialogs, table, file preview, empty state.

Stories contain synthetic values, not actual business screens. Disabled business actions do not call APIs. Interactive generic controls operate on local sample state.

Run `pnpm exec vitest run workspace/tests/basic-templates.vitest.tsx workspace/tests/enterprise-controls.vitest.tsx workspace/tests/platform-layouts.vitest.tsx workspace/tests/components.vitest.tsx`, `pnpm verify:config`, `pnpm verify:config-boundary`, `pnpm verify:layout`, `pnpm verify:docs`, lint, typecheck, production and Storybook builds and required CI. Test keyboard/focus, empty/loading/error, scoped layout, responsive overflow and physical iPad separately; JSDOM is not browser/device acceptance evidence.

No new numbered screen, business API, file storage, electronic signature, charting library or production authentication is introduced. Implement those against actual requirements, and reuse current templates instead of creating unnecessary copies.

---

<a name="branding"></a>

## Central branding and theme

Brand styling is separate from business policy, permissions and screen composition. The platform owns the reusable theme mechanism; the workspace owns company and tenant visual values.

<a name="branding--ownership-and-change-path"></a>

### Ownership and change path

| File | Responsibility |
| --- | --- |
| `framework/core/contracts/src/index.ts` | Serializable Brand token contract |
| `framework/design-system/src/index.tsx` | createBrandTheme, DesignProvider, shared MUI control defaults |
| `workspace/tenants/catalogue/src/configuration/main-brand.ts` | Main company brand and inherited defaults |
| `workspace/tenants/catalogue/src/configuration/tenants/<tenant>/tenant.ts` | Sparse tenant override |
| `workspace/tenants/catalogue/src/configuration/policy.ts` | Resolve default, parent and child overrides in ancestry order |
| `workspace/shell/src/branding.tsx` | Main-brand header and footer, outside the tenant theme |
| `workspace/apps/portal/app/layout.tsx` | Main-brand provider for every route |
| `workspace/apps/portal/src/composition/tenant-product-layout.tsx` | Effective tenant provider for authorized page only; application reuses snapshot policy brand |

<a name="branding--inheritance"></a>

### Inheritance

Main company defaults → root tenant → child tenant → deeper descendants. Existing tenant settings and tenant-product brand patches apply within their level, so a child can override inherited properties. The main chrome never consumes those overrides.

For example, Alpha inherits the company primary color and radius; Delta defines its own primary and radius; Delta 12 overrides only its primary and name and inherits the remaining tokens. To change inherited buttons, tabs, radio buttons, selected states, progress indicators and themed cards, edit the relevant brand definition; no screen rewrite is needed. Explicit overrides remain intentional. Product-specific brand overrides are supported by the existing policy mechanism but are not needed for routine branding.

Main tokens include primary and secondary colors, page and paper surfaces, text and muted text, border, corner radius, font family, button height and button font weight. MUI semantic success/error/warning colors stay distinct; disabled and focus states remain accessible. Component-specific sizing for layout or semantic status is not a separate brand. New components must consume theme tokens rather than hard-code brand hex colors. Custom HTML controls should use the shared design system or theme values.

The supplied company color/name are demo defaults, not approved corporate assets. A real logo, legal footer copy, contrast checks against approved colors and visual regression across every supported screen remain release acceptance work.

<a name="branding--verification"></a>

### Verification

Run `pnpm format`, `pnpm verify:config`, `pnpm typecheck`, `pnpm test:core`, `pnpm test` and the full CI suite. Inspect Alpha, Beta and Delta 12 in both products, including registration, confirmation, completion, dashboard and search. Confirm that the header/footer remain the company brand while interactive controls and surfaces follow the tenant. Generated backend configuration is unchanged by visual tokens.

---

<a name="ui-workflow"></a>

## UI workflow — current design

<a name="ui-workflow--screen-journey-and-state"></a>

### Screen journey and state

```mermaid
flowchart TD
    A[A101 Registration] -->|Valid input; no write| B[A102 Confirmation]
    B -->|Edit / Back| A
    B -->|Acknowledged explicit submit; valid receipt| C[A103 Completion]
    B -->|Unconfirmed result| B
    C -->|View details| D[A102 read-only details]
    D -->|Back| C
```

All three views share /[tenant]/[product]/application and one mounted form/workflow. A101 input state stays available across edit/review; A102 uses a frozen validated snapshot. Details refer to the submitted snapshot in this session, not a persistent retrieval API.

<a name="ui-workflow--visual-system"></a>

### Visual system

Neutral background, white rounded cards, static translucent surfaces, simple application header, progress strip and compact policy card. Default registration and review use responsive two-column layouts (landscape/tablet) and stack on narrow viewports. Delta demonstrates single-column; Delta-12 Life uses tabs and sticky registration actions. Tenant branding supplies accent color. No bottom-right completion preview, extra application sidebar or live blur/animation.

| View | Content | Behavior |
| --- | --- | --- |
| [A101](../screens/A101.md) | Party sections, payment, optional product design, coverage | Common accordion panels, validation, clear, Next |
| [A102](../screens/A102.md) | Read-only values and policy summary | Edit, back, mandatory acknowledgement, explicit Submit |
| [A103](../screens/A103.md) | Success message, receipt and policy card | View submitted details |
 
The Life product adds 13 design/premium/payout fields and scoped presentation; see [Life specification](../products/life.md). The current reference is a demo; actual insurer quote actions are disabled.

<a name="ui-workflow--implementation-map"></a>

### Implementation map

| File/directory | Responsibility |
| --- | --- |
| workspace/shell/src/index.tsx | Application header and providers |
| workspace/workflows/application | Form and typed navigation |
| workspace/screens/A101-information-registration/client/ | Registration, composition and actions |
| workspace/screens/A102-confirmation/client/ | Confirmation, composition, acknowledgement and mutation |
| workspace/screens/A103-completion/client/screen.tsx | Receipt-guarded completion |
| workspace/screen-templates/src | Frames, progress, layouts, sections and actions |
| workspace/screens/metadata | Screen identity/descriptor assembly and shared configuration data |
| workspace/screens/<screen>/configuration | Scoped presentation and template choice |

See [template contract](#screen-templates), [screen actions](workflow-and-interactions.md#screen-actions), [A101 execution trace](a101-execution-walkthrough.md#a101-execution-walkthrough).

<a name="ui-workflow--acceptance-and-limits"></a>

### Acceptance and limits

Keep all required inputs accessible after layout changes; invalid fields reveal the relevant panels, edit targets the matching section/tab. Disable conflicting actions during submission; no automatic write retry. A failed response does not prove no creation. Demo UI has no real quote, policy, durable draft or receipt retrieval. Browser and physical iPad verification, approved insurer rules, accessibility and transaction safety are required before release. Mockups are references, not verified screenshots.
