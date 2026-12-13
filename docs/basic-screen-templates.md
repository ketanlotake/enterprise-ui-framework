# Enterprise screen template catalogue and common UI guide

**Scope:** one common developer/BSA reference for all registered screen templates and shared enterprise controls. V1 demo implementation; UI layouts and controls are not business approval, production integrations or new numbered screens. Five numbered screens (A101–A105) currently use 12 original IDs; 10 additional reusable patterns bring the registry to 22 IDs across 15 categories. Edit/update reuses the registration pattern. A106 onwards is allocated only when a real business screen is specified.

## 1. Choose a template

| Category | Template IDs | Required content / inputs | Output / use | Source |
| --- | --- | --- | --- | --- |
| Registration / edit | registration-two-column, registration-single-column, registration-tabbed | Frame title, steps, step, subtitle, ordered section nodes, aside, actions | Input form / update form | [A101](screens/A101.md), [layouts](../workspace/screen-templates/src/layouts.tsx) |
| Confirmation | confirmation-two-column, confirmation-single-column, confirmation-tabbed | Same frame and layout slots; caller-supplied reviewed snapshot and controls | Read-only review / edit / submit | [A102](screens/A102.md), [workflow frame](../workspace/screen-templates/src/WorkflowLayout.tsx) |
| Completion | completion-centered, completion-wide | Frame and result children | Success/receipt/details | [A103](screens/A103.md), [pages](../workspace/screen-templates/src/pages.tsx) |
| Dashboard | dashboard-standard, dashboard-compact | title, children; optional actions | Workspace overview, cards | [A104](screens/A104.md), [pages](../workspace/screen-templates/src/pages.tsx) |
| Search / list | search-stacked, search-side-filter | title, filters, result children | Search results / table | [A105](screens/A105.md), [pages](../workspace/screen-templates/src/pages.tsx) |
| Details | details-standard | children; optional summary | Customer/policy details | [basic-pages](../workspace/screen-templates/src/basic-pages.tsx) |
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

## 2. Layout, responsive behavior and scope

- Single/two-column/tabbed workflows use the existing registered layout primitives. The initial tab may defer unvisited registration content; workflow defaults and validation remain parent-owned.
- Details, master–detail, documents, decision and administration use split panels that stack on narrow widths. sidebarVisible:false stacks content; it does not remove a slot. Left/top orders the secondary panel first. Local keyed panel identity is retained during reordering.
- Selection and report metrics use responsive grids (one column at narrow widths, two at small tablet widths and three at medium widths). Comparison is horizontally scrollable with row/column headers; history is an ordered list in caller-supplied order. Queue and report content panels support horizontal overflow.
- All page patterns respect density, header alignment and maxWidth through the shared frame. Workflow progress, sectionOrder and sticky workflow actions apply to their existing supported workflow renderers only.
- Scope configuration comes from local screen metadata; server resolves common → product → ancestor tenant → ancestor/product → descendant tenant → descendant/product. Use [configuration contract](screen-templates.md) for exact supported values, precedence, and validation. Template selection changes appearance, not access rights, field constraints or required actions.

## 3. Implementation and file map

| File | Responsibility |
| --- | --- |
| [registry.tsx](../workspace/screen-templates/src/registry.tsx) | Registered IDs and compatible template entrypoints |
| [basic-pages.tsx](../workspace/screen-templates/src/basic-pages.tsx) | Typed basic business slot contracts; composes platform layouts and display primitives |
| [layouts.tsx](../workspace/screen-templates/src/layouts.tsx) | Workspace workflow layout adapters; provide aside order, tab labels and reveal policy |
| [pages.tsx](../workspace/screen-templates/src/pages.tsx) | Workspace page/search/completion adapters; supply resolved labels and settings |
| [WorkflowLayout.tsx](../workspace/screen-templates/src/WorkflowLayout.tsx) | Workflow frame/action adapters, business sections, policy card and summary mapping |
| [context.tsx](../workspace/screen-templates/src/context.tsx) | ScreenTemplateProvider, resolved settings |
| [index.tsx](../workspace/screen-templates/src/index.tsx) | Public workspace exports |
| [framework design-system controls](../framework/design-system/src/enterprise-controls.tsx) | Business-independent interaction primitives |
| [framework screen primitives](../framework/screen-templates/src/index.tsx) | FormSection, LoadingState, ErrorState and generic layouts, frames, action bar and display components |
| [platform layouts](../framework/screen-templates/src/layouts.tsx), [frames](../framework/screen-templates/src/frames.tsx), [display](../framework/screen-templates/src/display.tsx) | Application-independent rendering; explicit props, no workspace imports |
| [platform layout tests](../workspace/tests/platform-layouts.vitest.tsx) | Direct generic API tests for slot order/state, tabs, focus, actions and display |
| [basic template stories](../workspace/screen-templates/src/basic-pages.stories.tsx), [existing template stories](../workspace/screen-templates/src/existing-pages.stories.tsx) | All 22 IDs and a stacked variant |
| [enterprise control stories](../framework/design-system/src/enterprise-controls.stories.tsx) | Interactive examples with synthetic data |
| [template tests](../workspace/tests/basic-templates.vitest.tsx), [control tests](../workspace/tests/enterprise-controls.vitest.tsx) | Slot preservation, data display, controlled actions, validation and UI state |

Platform owns generic UI controls, layout/frame/display primitives and lifecycle; development owns business templates, the 22 registered IDs, scope provider, screen metadata, START, queries, navigation and backend integrations. See [platform primitive API](screen-templates.md#platform-primitive-api). Do not move business IDs into framework. No new package, runtime template engine or generated registry.

## 4. Common enterprise UI controls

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

## 5. Developer recipe — new numbered screen

1. Confirm business purpose, required permissions, fields, action outcomes and actual API contract; use the [screen specification](screens/template.md).
2. Allocate next unused A-number via generator and create local identity/metadata. Declare a compatible template literal and sparse scoped overrides.
3. Author executable screen with mandatory START, pass resolved page configuration into ComponentConfigurationProvider and ScreenTemplateProvider, render via ScreenRuntime. Use actual authorized data and emit typed workflow outcomes.
4. Choose the correct entrypoint (WorkflowFrame/Columns/Actions, CompletionBody, PageTemplate, SearchListTemplate, BasicScreenTemplate). Add only actual new configurable IDs.
5. Test all required slots, scope inheritance, access, data loading and action/error behavior; verify iPad portrait/landscape and desktop. See [developer guide](developer-change-guide.md).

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

## 6. Preview and verify

Run `pnpm storybook`, then http://localhost:6006:
- Workspace / Existing screen templates — 12 original IDs.
- Workspace / Basic screen templates — 10 new IDs and stacked decision example.
- Framework / Enterprise controls — dialogs, table, file preview, empty state.

Stories contain synthetic values, not actual business screens. Disabled business actions do not call APIs. Interactive generic controls operate on local sample state.

Run `pnpm exec vitest run workspace/tests/basic-templates.vitest.tsx workspace/tests/enterprise-controls.vitest.tsx workspace/tests/platform-layouts.vitest.tsx workspace/tests/components.vitest.tsx`, `pnpm verify:config`, `pnpm verify:config-boundary`, `pnpm verify:layout`, `pnpm verify:docs`, lint, typecheck, production and Storybook builds and required CI. Test keyboard/focus, empty/loading/error, scoped layout, responsive overflow and physical iPad separately; JSDOM is not browser/device acceptance evidence.

No new numbered screen, business API, file storage, electronic signature, charting library or production authentication is introduced. Implement those against actual requirements, and reuse current templates instead of creating unnecessary copies.
