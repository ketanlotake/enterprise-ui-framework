# Workflow and interactive UI contracts

**Audience:** architects and application developers. Current screen lifecycle, typed API actions, backend-acknowledged navigation, live presentation and component events. Historical branch-status notes remain evidence of the decisions at their time; use [capabilities](../02-framework-capabilities.md) and exact-revision tests for verified status.

## Detailed chapters

- [Mandatory screen START, local operations and workflow navigation](#screen-actions)
- [Persistence-gated application workflow](#persistence-gated-workflow)
- [Response-driven workflow and conditional screen presentation](#conditional-screen-flow)
- [Dynamic UI interactions](#dynamic-ui-interactions)

<a name="screen-actions"></a>

## Mandatory screen START, local operations and workflow navigation

Status: current V1 demo runtime contract. No new insurer API or persistent workflow state is introduced.

<a name="screen-actions--responsibility-contract"></a>

### Responsibility contract

| Owner                  | Responsibility                                                                                                                             |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Workflow               | START of business process, initial screen, typed navigation outcomes, destination state eligibility, shared draft and protected completion |
| Screen definition      | Stable ID, React component and mandatory START                                                                                             |
| Screen START           | Prepare prerequisites, validate input, load necessary data; never an irreversible write                                                    |
| Screen/component hooks | Form validation, component operations, ordinary API queries and mutations                                                                  |
| Services               | Typed API transport and business service integration                                                                                       |
| Platform runtime       | Entry lifecycle, loading, retry, cooperative cancellation, optional coordinated action helper                                              |
| Backend                | Authoritative permissions, validation, transactions and committed destination                                                              |

No API action registry in defineScreen, no mandatory destination IDs or navigation mode flags in action handlers, no new workflow DSL, dependencies or application JSON. Templates and tenant/product overrides stay in the existing typed hierarchy and cannot bypass mandatory business checks.

<a name="screen-actions--mandatory-start"></a>

### Mandatory START

```tsx
import {
    defineScreen,
    noInitialization,
    type ScreenProps,
} from '#framework/screen-engine/index.ts';

function Example({ input }: ScreenProps<string>) {
    return <p>{input}</p>;
}
export const definition = defineScreen({
    id: 'example',
    Component: Example,
    START: noInitialization,
});
```

All five numbered screens and the screen generator use this contract. The function is required both by TypeScript and runtime registration. Explicit noInitialization is a pure void operation with a synchronous ready path; it avoids a hydration-dependent loading flash where all prerequisites are already supplied.

For required initial data use a typed START function:

```tsx
type Data = { label: string };
function Example({ startData }: ScreenProps<string, WorkspaceContext, Data>) {
    return <p>{startData.label}</p>;
}
const definition = defineScreen({
    id: 'example',
    Component: Example,
    START: async ({ input, workspace, signal }) => {
        // Use a real scoped read service, with cooperative cancellation.
        return loadRequiredData(input, workspace, signal);
    },
});
```

The second snippet is illustrative; WorkspaceContext and loadRequiredData are supplied by the caller. START may return synchronous or asynchronous typed data; startData is passed only after success. Non-no-op handlers run after commit, not during render. No-op renders immediately; even other synchronous handlers run through the committed entry lifecycle and may briefly show loading.

START runs once per mounted entry (including return to a previous screen), not on normal prop changes. Use entryKey for an explicit new business entry with the same screen ID. Retry repeats the original entry inputs. Scope changes remount the entry using screen/user/tenant/product/locale/permission identity. Callers must unmount or key a new entry when repeating the same screen for a different business purpose. Strict Mode may replay setup; handlers must be safe to repeat and read-only. AbortSignal is cancelled on exit; late results cannot update the old runtime. Independent reads belong to their mounted consumer; cancel obsolete requests without cancelling unrelated work. No automatic form reset or repeated writes on START.

Lazy preload caches module definitions, never START data or user context. The actual START is executed on entry, not on preloading. Initial Next.js route and dashboard streaming still use existing Suspense boundaries.

<a name="screen-actions--implemented-screen-lifecycle"></a>

### Implemented screen lifecycle

| Screen | START                                                                                                                                  |
| ------ | -------------------------------------------------------------------------------------------------------------------------------------- |
| A101   | initializeRegistration; START uses authorized saved model when present, otherwise scoped defaults. React Hook Form mounts after START. |
| A102   | Check the supplied review snapshot and prepare payment frequency facts                                                                 |
| A103   | Check receipt ID                                                                                                                       |
| A104   | Explicit noInitialization; authorized count stays streamed from server                                                                 |
| A105   | Fetch required customers through the scoped getCustomers read with the entry AbortSignal                                               |

Loading -> ready/error. On error the generic runtime renders a safe message and explicit Retry; on success the screen renders with original live input and typed startData. No irreversible operation belongs in START.

<a name="screen-actions--navigation-belongs-to-workflow"></a>

### Navigation belongs to workflow

The application uses existing workflow.ts as a small typed transition function, not a new framework engine. startApplication initializes the process; ApplicationWorkflow supplies shared form state and installs the backend-acknowledged screen. Screens dispatch outcomes; the current screen action's `next` list selects the destination.

```ts
dispatch({ type: 'NEXT', data });
dispatch({ type: 'BACK' });
dispatch({ type: 'SUBMISSION_RESULT', result: { status: 'success', receipt }, snapshot });
```

A101 validates locally before emitting its event. The workflow freezes the snapshot. A102 owns acknowledgement and API mutation; the workflow accepts completion only for the current reviewed snapshot with a nonempty receipt. Edit/back restores the draft; receipt details cannot re-enter submission. For persisted navigation, guards in the owning workflow verify that the acknowledged screen is compatible with its business state. UI-only routing can use pure transition guards. Existing application has no extra medical or approval screen; no hypothetical route is registered. Reusable nested subflows and a generic workflow registry remain deferred until a real second process needs them.

<a name="screen-actions--persisted-navigation-is-dynamic-by-convention"></a>

#### Screen actions choose the next screen

[ADR-045](../decisions/ADR-045.md). A process screen action lists where it can go, in order. The first entry whose rule holds wins; the last entry has no rule and is the default.

```ts
// A102 configuration.server.ts
BACK: { handler: 'back', next: [{ when: 'submitted', to: 'A103' }, { to: 'A101' }] },
SUBMIT: { handler: 'submit', loading: 'screen', next: [{ to: 'A103' }] },
```

| Screen | Action  | Next screen                       |
| ------ | ------- | --------------------------------- |
| A101   | NEXT    | A102                              |
| A102   | BACK    | A103 if submitted, otherwise A101 |
| A102   | SUBMIT  | A103                              |
| A103   | DETAILS | A102 (receipt details)            |

Rules are named pure functions in [`rules.ts`](../../app/processes/application/definition/rules.ts) (`submitted`, `monthlyPayment`, `annualPayment`) over the validated model, tenant, product and receipt. To change a destination for one tenant or product, set `next` in that screen's `overrides/<scope>.ts`; the most specific scope replaces the action's whole list. `pnpm config:report <tenant> <product>` prints the effective lists.

Each resolved screen carries its own scope-merged `next` lists on `screenActions`, and the browser holds only the current screen's: the entry passes the first screen's lists and each step response carries the destination's (`{ …acknowledgement, next, view }`). No process-wide flow is sent to the browser. Screens only dispatch outcomes (`{ type: 'BACK' }`); `ApplicationWorkflow.persist(event)` takes the current screen's action list, picks the destination and sends `{ workflowId, version, action, data, requestedScreenId }`. For NEXT the portal server loads the registration rules once, validates the submitted data, then re-evaluates the rule and rejects a different proposal ([ADR-046](../decisions/ADR-046.md)). Screen metadata is the only source of these lists; the composed view does not repeat them. The backend accepts a move only if the destination is on that screen action's exported list (`scope.N.flow.<screen>.<ACTION>`) and is the screen of the resulting workflow stage, then responds with the committed `screenId`, version, optional receipt and server-composed view. The workflow checks the acknowledgement and stage eligibility before installing it. Destinations stay within the input → review → result stages; adding or skipping a step is STRUCT-10. Direct entry and resume are separately authorized; see [ADR-031](../decisions/ADR-031.md).

#### Business processes and the action vocabulary

[ADR-047](../decisions/ADR-047.md). A _process_ (for example, `application`) is the definition: its stages and the screen for each, scoped per tenant and product. A _workflow instance_ is one user's run of it (`workflowId`). The server APIs take a `processId`: `resolveProcessEntry`, `resolveProcessScreen`, `resolveStageChecks`, the `advanceProcess` server action and `processService`. The browser's write transport is the process-independent `useProcessTransport` (`#framework/screen-engine`).

[ADR-048](../decisions/ADR-048.md). The shared manager knows a process only through its registration:

```
app/processes/<process>/
  definition/process.ts        stages, steps (ProcessDefinition<Id, Stage, Screen>)
  definition/rules.ts          named next-screen rules
  definition/registration.ts   defineProcess({ definition, screens, variants,
                               inputStage, permission, rules, moves })
  client/<Process>Workflow.tsx business-specific controller on useProcessTransport
app/configuration/catalogue/process-resolver.ts   one line per process (registry)
app/portal/src/api/process-bindings.ts            one line per process (schema, commit, view)
```

The manager, `processService`, `advanceProcess`, `snapshot.ts` and `contracts/process.ts` never import a process's own types. A process builds its transport schemas from the shared factories (`processTransitionSchema`, `processViewAcknowledgementSchema`, `screenNextSchema`).

One name per step, end to end:

| Screen action / event / transport | Meaning                                                                                |
| --------------------------------- | -------------------------------------------------------------------------------------- |
| `NEXT`                            | Validated input moves to review                                                        |
| `BACK`                            | Back from here: review to input (optionally one section), or receipt details to result |
| `SUBMIT`                          | Review is submitted and gets a receipt                                                 |
| `DETAILS`                         | Result shows the read-only receipt details                                             |

Each step response carries the destination's `next` lists, checked by the process's own `screenNextSchema` instance (`applicationNextSchema`). The resolved screen keeps them in a top-level `next`, apart from its actions. The browser view gets `BrowserScreenConfiguration`, which omits them.

<a name="screen-actions--ordinary-component-api-calls"></a>

### Ordinary component API calls

Use local React hooks and typed service functions directly for independent operations when appropriate, without registration in defineScreen or the workflow. A105 START and CustomerSearchComposition use the same scoped getCustomers read; the composition uses apiAction (built on resultAction), local state and ActionRegion for cancellable refresh. Product-specific premium/rate operations remain disabled pending approved service contracts. For a future premium component, use a scoped typed service, input validation, stale-result protection and disabled conflicting controls; do not invent financial values.

<a name="screen-actions--typed-api-actions"></a>

### Typed API actions

Use [defineEndpoint](../../framework/http-client/browser.ts) in browser data access for method,
scope/path, request schema, optional body projection and response schema. The centralized Axios
client handles no-store, same-origin requests, cancellation, timeout, safe status and session expiry.
No screen imports Axios; server transport and protected BFF behavior remain centralized.

The action is configured in the owning screen:

```ts
REFRESH: apiAction({
    api: getCustomers,
    input: () => ({ tenantId: ctx.tenantId, productId: ctx.productId }),
    mapResponse: toCustomerRows,
    apply: setCustomers,
    loading: { type: 'section', target: 'results' },
});
```

Input is captured at execution, not render time. The API validates its request and raw response,
then the pure screen mapper can rename, filter or derive values. For a response already in the
required shape omit mapResponse. apply receives only the inferred mapped output and may update
mounted screen state, explicit React Hook Form fields via applyFormResponse, or a workflow-owned
result via its existing setter. Use a validated snapshot and isCurrent for input-dependent results;
do not apply stale or aborted values or interpret a mapper as business authorization. No new
state store, API registry, query cache or workflow controller. Independent operations use local state and typed services, with cancellation and no automatic write retry. Do not wrap a committed
Server Action transition in a new HTTP API, and do not invent premium or rate endpoints.

<a name="screen-actions--optional-coordinated-actions"></a>

### Optional coordinated actions

useScreenActions({ACTION:{execute,loading}}) remains an optional helper for coordinated screen actions. It provides typed keys, synchronous duplicate lock, safe error state, AbortSignal and stale completion protection. execute may return a typed result or a promise. run(id) retains its boolean result; runResult(id) returns success with the inferred value, or busy, obsolete, or error. resultAction applies a validated result only if the signal is live and its optional isCurrent check passes. Opt in to latest-read only for a read; the same read can supersede itself and cancelRead invalidates it. Writes keep the synchronous exclusive lock. See [dynamic UI interactions](#dynamic-ui-interactions). isExecuting() checks the synchronous lock inside event handlers. Ordinary React event handlers and local typed service operations need no wrapper.

| Mode    | Rendering convention                                                        |
| ------- | --------------------------------------------------------------------------- |
| none    | No indicator; lock still applies                                            |
| button  | Default; disabled button with processing label or spinner                   |
| section | ActionRegion at a named target                                              |
| screen  | ActionRegion at screen level and explicit disabling of conflicting controls |

ActionRegion exposes a status and aria-busy; it is not an automatic modal overlay or authorization mechanism. Caller binds disabled controls. A101 uses the helper for NEXT/CLEAR; A102 uses it to coordinate a single confirmed write and receipt outcome; A105 uses apiAction with the existing customer read service and local state. Unmount aborts the controller signal but does not roll back a server write. Backend idempotency remains open; no automatic write retry.

<a name="screen-actions--verification"></a>

### Verification

Tests cover missing START, no-op fast path, async gating, retry, stable re-render, scope cancellation, lazy preload vs actual entry, action locking, regional status, workflow outcome guards and obsolete receipts. Existing integration and browser regression tests remain required. Run pnpm verify:layout, pnpm verify:docs, pnpm verify:config, pnpm lint, pnpm typecheck, pnpm test:core, pnpm test and pnpm build. Historical introduction: PR #9. Check the exact current revision's CI for evidence; this guide is not a test result.

<a name="screen-actions--conditional-response-driven-behavior"></a>

### Conditional response-driven behavior

See [conditional screen flow](#conditional-screen-flow). The workflow selects an ordered guarded transition from typed submission results; an unconfirmed response stays on A102 with a safe message. A102 applies optional entry presentation after START, and A105 recomputes local conditional presentation after scoped query refresh.

Current hybrid process: the mandatory START lifecycle remains, while Next's Server Action returns a server-selected destination view only after committed persistence. The former custom lazyScreen/preloadWhenIdle wrapper is removed; native Next/React loading applies. See [ADR-017](../decisions/ADR-017.md).

---

<a name="persistence-gated-workflow"></a>

## Persistence-gated application workflow

Status: development implementation; CI and review required. H2 file storage is for synthetic demo data, not an approved production database.

<a name="persistence-gated-workflow--rule"></a>

### Rule

No business-screen transition inside A101–A103 is applied in the client until the server acknowledges the committed workflow ID, version and destination. Persisted navigation is response-driven by default: there is no navigation type or separate action-to-destination configuration. A typed screen event may propose an optional destination selected by a condition; the backend validates it before committing. Client-only layout tabs are not screen transitions. Leaving the application via unrelated shell navigation is not guarded by this change.

<a name="persistence-gated-workflow--input--execution--output"></a>

### Input → execution → output

| Stage         | Source                                               | Responsibility                                                                                                                                      |
| ------------- | ---------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Screen action | A101/client/actions.ts or A102/client/actions.ts     | Validate form, or request BACK/SUBMIT                                                                                                               |
| Runtime       | workflows/application/client/ApplicationWorkflow.tsx | Send workflow ID, current version and action; block duplicate in-flight operations                                                                  |
| BFF           | composition/workflow-action.tsx                      | Next Server Action, same-origin, scope authorization and schema validation                                                                          |
| Adapter       | app/data-access/server.ts                            | Authenticated upstream request                                                                                                                      |
| Backend       | WorkflowController.java, WorkflowService.java        | Independently authorize, validate data and allowed transition, lock checkpoint and commit                                                           |
| Response      | workflows/application/client/entries.server.tsx      | Server-selected React entry for the acknowledged destination                                                                                        |
| Client        | ApplicationWorkflow.tsx                              | Validate acknowledgement and destination eligibility, install active view and navigation state together, supply interactive state and execute START |

A101 NEXT stores the full validated draft and confirmation position together. A102 BACK (with section) stores the return position before restoring the draft. SUBMIT finalizes the stored draft, not client-supplied replacement data. Completion and read-only details transitions persist their position. Failed responses leave the screen mounted. The UI retains the exact uncertain operation and offers explicit retry using the existing replay contract. Reloading a URL with an opaque workflow ID reads the last committed checkpoint. A definite initial validation rejection allows correction. During an uncertain write, the application view is inert, but shell navigation remains available. Reloading or leaving loses the mounted pending operation and unsaved edits; reopening the workflow URL reads the authoritative committed position and model. If the first attempted save did not commit, there is no checkpoint and the URL is not found. A replay of the immediately previous operation with the same version/action (and same NEXT data) returns the existing acknowledgement; stale or invalid transitions return 409. The database is scoped to tenant, product, user and workflow ID.

Completed workflow records appear in the customer list/count. The legacy direct application endpoint still exists for API compatibility and remains a separate in-memory demo path. Do not treat it as durable submission.

<a name="persistence-gated-workflow--local-database"></a>

### Local database

Default: `jdbc:h2:file:./workspace-workflows`, relative to backend process working directory. Override using WORKFLOW_DB_URL, WORKFLOW_DB_USER and WORKFLOW_DB_PASSWORD. Tests use an in-memory database. Never use real customer data. Production needs reviewed migrations, encryption, secrets, backups, retention and an approved database.

<a name="persistence-gated-workflow--active-screen-resolution"></a>

### Active-screen resolution

Initial page calls resolveProcessEntry(scope, processId, screenId), defaulting to A101 only for a new workflow. For resume, the authorized checkpoint selects the current screen. Product presentation, composed view and relevant committed model cross the RSC boundary; the configuration catalogue does not. After a committed backend transition, the Server Action calls resolveProcessScreen(context, acknowledgement.screenId) locally. The server consumes the resolved composition, section ordering and section labels and selects the destination React slots. No standalone screen, composition plan or configuration snapshot is returned to the browser. The active view carries component and template properties needed by its interactive islands, not the configuration catalogue.

The client strictly validates acknowledgement metadata (workflowId, version, screenId, receiptId). `persist(event)` has no required destination argument: the response `screenId` selects the view; if the event provided a conditional `screenId` the request includes `requestedScreenId` and the acknowledgement must match it. `applyCommittedApplicationTransition` checks the corresponding semantic review state before committing the client checkpoint. Unknown, stale or incompatible destinations are rejected without changing screens or advancing the checkpoint, and uncertain operations retain the exact replay payload. START facts, such as committed payment frequency, are passed inside the view. The separate JSON transition API returns the backend acknowledgement only; it does not resolve a screen. No extra browser or upstream configuration request is introduced. A failed server composition leaves the previous screen visible; matching committed operations can be replayed. Resume now restores the persisted model and version using the authorized read contract; see ADR-031.

Whole-process aggregation exists only in app/tests/configuration-fixture.ts; production resolution is single-screen only.

<a name="persistence-gated-workflow--remaining-work"></a>

### Remaining work

- Application-list discovery, incomplete-field draft saving/autosave, expiry/retention and production Cosmos DB integration remain future work. Resume by opaque workflow ID is implemented against the demo database; no browser data storage.
- Replace or retire legacy direct submission; define production transaction boundaries and idempotency history.
- A102 BACK now conditions its destination on editable versus completed receipt-detail state (A101 versus A103). Add further concrete branches and entry-state/eligibility rules only when the authoritative service supports them. The optional proposed `requestedScreenId` is validated before persistence; otherwise the backend chooses as before. Arbitrary direct entry (other than the authorized persisted position), external navigation policy and cross-tab reconciliation remain separate requirements.

<a name="persistence-gated-workflow--server-composition-boundary"></a>

### Server composition boundary

The server validates both resume and transition responses with workflowCheckpointSchema. The portal delegates the resolved screen to the workflow’s server-only entry map. ScreenRenderer supplies the shared template and component settings. Initial page selects the product UI provider and creates the new or resumed active screen React tree on the Next server. A101 and A102 map ordered descriptors to React sections in their client composition modules. The screen action uses a single Server Action POST; it reauthorizes independently, invokes the same workflow service, then composes only the acknowledged destination. The returned React Server Component payload contains the selected screen entry and its required configuration and provider props, plus the checkpoint. The client workflow owns mounted navigation derived from the committed backend model; A101 START initializes the form from that data after BACK (with section) or resume, preserving mounted panel preferences when available. Product-specific interactive bindings use the selected coverage renderer token and presentation props rather than the composition plan. Template layout, tabs, actions and field interactivity remain client-side. A102 START reads payment from the committed snapshot; A103 requires the committed receipt. The JSON transition endpoint returns an acknowledgement only; it is not used by the browser process.

The Server Action is not a second navigation request and does not return JSX through JSON. No browser persistence is introduced. Recovery on refresh uses the authorized checkpoint read; see ADR-031. The RSC transport and latency require actual production build and browser CI evidence.

The old client materialization and idle screen preload helpers are removed. Browser data access retains reads, while navigation writes use the Server Action. Compatibility JSON routes remain explicitly separate. See [ADR-017](../decisions/ADR-017.md).

See [ADR-019](../decisions/ADR-019.md) for mounted-state retry and the UI-only phase boundary. ADR-030 adds only the optional `requestedScreenId` contract field and a pre-commit eligibility check; the existing demo routes, database and authorization remain unchanged.

<a name="persistence-gated-workflow--start-and-resume-from-the-committed-model"></a>

### START and resume from the committed model

The existing transition response includes the saved application model along with checkpoint metadata. The browser validates and uses that model to mount the selected screen; BACK restores from this model, not a remembered browser snapshot. The compatibility JSON BFF response remains acknowledgement-only. A fresh URL `/{tenant}/{product}/application` initializes defaults; after the first save attempt the URL carries only `workflowId`. A definite first-write rejection removes it; an ambiguous outcome retains it so the same URL can retrieve the last committed state.

On reopening the URL, `GET /api/v1/{tenant}/{product}/workflow-transitions/{workflowId}` independently authorizes tenant/product/user and reads version, current screen, receipt and saved model without writing. Missing/unauthorized IDs fail closed. Only the returned screen is resolved/composed; START initializes its controls from the prepared model without a second GET. Receipt details are non-editable and completion requires a receipt. See [ADR-031](../decisions/ADR-031.md) for the Cosmos DB production mapping and remaining gaps.

---

<a name="conditional-screen-flow"></a>

## Response-driven workflow and conditional screen presentation

Status: merged in PR #11; full CI passed.

<a name="conditional-screen-flow--ownership-and-execution"></a>

### Ownership and execution

A screen emits a typed, validated outcome and may select an optional destination using conditions in its executable action. For UI-only transitions a pure guard selects the first matching transition. For persisted transitions the backend checks any screen-selected destination before commitment and acknowledges the actual destination and the owning workflow verifies its semantic state compatibility before the UI installs it. No navigation-mode configuration is required. If no match exists, the caller must explicitly stay or reject. An unconditional transition belongs last. No new workflow registry, DSL, persistence engine or generated files.

The existing typed screen input carries the workflow-owned data required for the entry. START loads or derives typed prerequisites. React Hook Form and mounted React state own live local values and API responses. Do not copy whole responses into shared workflow state; pass only the facts another screen actually needs.

Static hierarchy resolution is unchanged: common -> product -> each ancestor tenant -> ancestor/product. Apply optional local conditional rules over the effective static configuration in the same order, with declaration order breaking ties within a scope. Rules from unrelated scopes are not executed. Re-evaluate from the original static base each time; never use last dynamic output as the next base. No dynamic data is put in shared caches or server metadata.

<a name="conditional-screen-flow--conditional-workflow"></a>

### Conditional workflow

```ts
const target = selectTransition(result, [
    { when: (r) => r.status === 'success' && r.receipt.id.trim().length > 0, target: 'completion' },
    { target: 'confirmation' },
]);
```

Actual application flow: A101 validates and emits registration data; the workflow freezes its snapshot. A102 submits to the existing BFF, dispatches SUBMISSION_RESULT (success receipt or unconfirmed), and the workflow accepts completion only for the active snapshot and nonblank receipt. Failed or malformed responses stay on confirmation with a safe warning; obsolete responses are ignored. No auto-retry of writes. There is no real medical eligibility API or extra review screen. A102 BACK goes to A101 for editable review or A103 for completed receipt details by its `next` list (ADR-045). Future persisted branches use the same acknowledged-destination protocol without an extra navigation mode; the service and workflow must support the destination and its state prerequisites. See [ADR-030](../decisions/ADR-030.md).

<a name="conditional-screen-flow--entry-presentation"></a>

### Entry presentation

```ts
defineScreen({
    id: SCREEN_IDS.confirmation,
    Component: ConfirmationScreen,
    START: ({ input }) => ({ payment: input.state.snapshot.payment }),
    presentation: {
        ancestry: (workspace) => tenantPath(workspace.tenantId),
        ids: ['field.confirmed'],
        rules: [
            {
                when: ({ input, startData }) =>
                    input.state.step === 'confirmation' && startData.payment === 'annual',
                components: {
                    'field.confirmed': {
                        description: 'Review the annual payment frequency before confirming.',
                    },
                },
            },
        ],
    },
});
```

Excerpt of A102. The runtime applies the rules after successful START; each server-composed screen uses its owning definition's presentation. The current input may change without rerunning START. The normal acknowledgement, snapshot validation, and permission checks are unchanged.

<a name="conditional-screen-flow--live-response-presentation"></a>

### Live response presentation

A105 START returns customers from the scoped getCustomers read. CustomerSearchComposition owns the mounted results and REFRESH action, passing the latest status and count to ConditionalPresentation. Rules belong to the A105 executable screen, not a server-side configuration list. When a successful response contains zero customers, search is disabled and a helper message is shown; Delta-12 Life receives policyholder wording. Refresh uses the existing read API; a nonempty response restores the inherited presentation. A failed refresh is not treated as an empty result.

```ts
const presentation = {
    ids: ['field.filter'],
    rules: [
        {
            when: ({ backend }) => backend.status !== 'error' && backend.count === 0,
            components: {
                'field.filter': {
                    disabled: true,
                    description: 'No customers are currently available. Refresh to check again.',
                },
            },
        },
    ],
} as const satisfies ConditionalPresentationSpec<CustomerPresentationFacts>;
```

A rule may also declare tenantId and/or productId. Form and backend conditions use the same ConditionalPresentation boundary and ScreenFacts<Form, Backend> contract. Keep facts in mounted screen state, subscribe only to relevant fields with useWatch, and project validated API response facts. Denial-only guards run after hierarchical presentation rules, so more specific presentation overrides cannot undo an active guard.

<a name="conditional-screen-flow--safety-and-limits"></a>

### Safety and limits

Supported generic dynamic properties: label, description, order, columns, variant, disabled, and explicitly opt-in visible. ADR-022 adds opt-in dynamicFields for tightening requiredness, options, numeric/string bounds and validation messages. Pure computed patches may project validated facts. Only controls that consume these properties respond; existing template order may take precedence. Visibility cannot hide mandatory components and cannot reveal statically hidden controls; static read-only/disabled cannot be enabled dynamically. Runtime checks reject unknown local IDs and unsupported properties. Keep the rule allowlist limited to actual screen metadata IDs; tests verify the implemented examples. Do not use dynamic UI to set authorization, defaults, read-only values or rewrite API payloads. Opt-in field constraints can only tighten static requirements; validate effective constraints in the owning form/action and keep authoritative contract checks. Business-sensitive dynamic requirements must be implemented and validated by the owning form schema and authoritative backend; use ordinary React composition for registered structural/layout changes, not arbitrary runtime renderer injection. UI controls are not security gates. Pure predicates must not mutate input, call services, or perform side effects.

Current runtime shares only static source definitions and indexes and never serializes rule functions through server components. Dynamic results exist only within the mounted screen/component. Existing abort and obsolete snapshot protections apply. Do not treat an unconfirmed write as a definite failure; durable idempotency and reconciliation remain separate work.

<a name="conditional-screen-flow--verification"></a>

### Verification

New core tests cover guard order/no match, hierarchy precedence, unrelated scopes, static protection, reversal and invalid patches; runtime tests cover START and changed input; component tests exercise scoped customer START plus refreshed API data and declared target IDs. Existing build, Storybook, E2E and performance gates remain required. Local full build/browser verification is not claimed.

<a name="conditional-screen-flow--combined-screen-facts"></a>

### Combined screen facts

A101 Life watches only the policy currency. Its product-owned app/screens/application/A101-information-registration/rules/presentation/life.ts hides the optional cross-rate row unless AUD is selected. The cross-rate field is already optional in both validation contracts; its numeric validation applies only to AUD. Values are retained during toggles, and the existing review projection omits an inapplicable cross rate. This is UI presentation, not a new insurance eligibility rule.

A105 combines the local search filter with the real customer API count/status. The optional Clear search action is visible only when the filter is nonblank and the latest successful response has customers. Pending/error responses hide it. No fake insurer API or premium calculation has been added.

Use ConfiguredOrder items marked `optional` for explicitly optional custom controls and their layout slots. Dynamic visibility remains opt-in via optionalVisibility; mandatory and statically required components cannot be hidden by the resolver. Guards accept only visible:false and disabled:true and are recomputed from the immutable base on every facts change. Form values are not automatically erased; applicability, normalization and requiredness belong to the corresponding client and backend contracts.

<a name="conditional-screen-flow--product-ui-provider"></a>

### Product UI provider

createProductUiProvider replaces createProductHost. It supplies executable product-specific interactive bindings to ApplicationWorkflow; it does not own navigation, persistence, screen composition or the server configuration catalogue. The product-ui-provider.tsx file and active references are renamed. Existing Life/Health validation and product coverage variants are unchanged.

See [dynamic UI interactions](#dynamic-ui-interactions) for the new typed action and response patterns.

---

<a name="dynamic-ui-interactions"></a>

## Dynamic UI interactions

Current task branch implements ADR-022. Existing Spring Boot and OpenAPI contracts are unchanged.

| Need                     | Existing owner / new capability                                                                                                                                                                                                                                         |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Scoped navigation        | Workflow calls selectScopedTransition(facts, scope, ancestry, rules). Child+product wins over child, ancestor, product and common. No match means stay/reject explicitly.                                                                                               |
| Local history and repeat | startScreenHistory, visitScreen and backScreen retain cloned entry inputs and issue a new entryKey. ScreenRuntime remounts and runs START on changed key.                                                                                                               |
| Action result            | runResult returns success/value, busy, obsolete or error. Existing run remains boolean. resultAction executes typed service, checks signal and relevance, applies synchronously.                                                                                        |
| Dependent reads          | mode latest-read explicitly for reads; cancelRead on dependency change; stale successes and failures are obsolete when isCurrent returns false; use separate controllers for independent operations. Never automatically retry or cancel a persisted write as rollback. |
| Dynamic rules            | ConditionalPresentationSpec.dynamicFields opts specific field IDs into required=true, intersected options, tighter bounds and validation messages. Rule components may be a pure function of typed facts.                                                               |
| Field updates            | updateFormModel stages explicit typed multi-field changes and validates affected fields together; applyFormResponse delegates to it for validated API results. Choose explicit resetField/setValue/clearErrors policies; never blindly spread a response into the form. |
| Validation               | Use configuredFieldIssues with the effective configuration at validation time, plus RHF/Zod. Presentation alone is not validation. Use trigger(names) for section checks.                                                                                               |
| Field errors             | applyFieldErrors maps recognized service codes to developer-owned field paths/messages. Unknown codes require a safe root error. No raw service text or raw paths.                                                                                                      |
| Optional content         | ConfiguredOrder (optional items) and existing composition slots; only optional registered content. Never hide required controls.                                                                                                                                        |
| Leave protection         | Existing beforeunload hook is now connected to A101 dirty state. Controlled ConfirmationDialog remains the in-app leave pattern; no global router interception.                                                                                                         |

<a name="dynamic-ui-interactions--working-examples"></a>

### Working examples

A105 customer refresh uses resultAction to apply typed existing API data only while mounted; existing response-driven presentation remains. A101 Life fields use opt-in rules for the same conditional requiredness already present in the product Zod schema. Financial buttons remain disabled in the actual portal pending approved service contracts; A101 Calculate premium can execute a supplied UI adapter in integration tests. The screen action uses the existing bounded read controller and a validated response, and updates the Policy summary without modifying configuration.

Storybook Platform/Dynamic interactions is an isolated UI-only example, not a business screen or API. It demonstrates a mock validated lookup, response-derived dropdown choices, explicit invalidation, section validation, recognized errors, local skip/back history and repeated entry keys. No fake financial quote or committed workflow.

<a name="dynamic-ui-interactions--scope-boundaries"></a>

### Scope boundaries

The application process still uses the original NEXT/BACK/SUBMIT acknowledgement destinations. The local history functions do not authorize any route or persist data. Actual multi-screen business branching needs an approved workflow/contract; no backend work in this phase. Nested persisted workflows, route-wide leave handling, live uploads and session/offline policies remain separate use cases. See future-scope.md.

<a name="dynamic-ui-interactions--current-screen-resilience-follow-up"></a>

### Current-screen resilience follow-up

- START and explicitly read-only latest-read actions default to a 30-second timeout; override with startTimeoutMs or timeoutMs. START is initialization only, not a persisted write. Timeouts release the UI, abort the signal and suppress late results; explicit retry remains available. Mutations do not acquire automatic timeouts or retries from the screen engine.
- On dependency change, cancelRead and clearError for the affected action; use applyFieldLifecycle with an explicit retain or clear policy and clearError only for inapplicable errors. Requiredness and applicability remain the screen schema's responsibility. Do not globally unregister fields or infer business rules from visibility.
- applyFieldDefault requires caller evidence that the field is registered, plus pristine and untouched state; the helper does not rely on private React Hook Form internals.
- A101 makes its input region inert during actions and focuses an available invalid field after validation opens the panels. The screen runtime isolates rendering failures with safe feedback; it does not automatically replay actions or reset drafts.
- Cancelled document uploads release the local wait even if the service ignores cancellation. They still require explicit reconciliation; a late acknowledgement does not update the UI.

The dependency and field-lifecycle example is synthetic. Production applicability mappings and actual iPad/focus/performance acceptance require separate evidence.

The calculation result is scoped to the mounted process and its validated input key. Changes and Clear invalidate it; late or malformed responses cannot populate the summary. A102 displays the matched result after committed NEXT, with no extra calculation request. No durable insurer result or production API is implied.

<a name="dynamic-ui-interactions--screen-owned-response-composition-adr-027"></a>

### Screen-owned response composition (ADR-027)

A101 Life supplies the matched, validated calculation status to existing declarative presentation for its action label/disabled state; stale input keys reset the facts. A105 selects one of its authorized registered template IDs and swaps table/empty/error content using the validated customer read. The parent composition owns filter and refresh state so local layout changes do not reset it. No generic runtime registry or insurer API has been introduced. See [ADR-027](../decisions/ADR-027.md).

<a name="dynamic-ui-interactions--cross-field-synchronization-and-global-model-updates-adr-033"></a>

### Cross-field synchronization and global model updates (ADR-033)

Global means the current application instance, not a Node.js global singleton. Any editable screen component under its FormProvider can read the current form and write explicitly authorized fields, regardless of section or render order. A102 and other committed views are read-only snapshots; persisted data is changed through the existing validated and acknowledged workflow.

```ts
// In a screen-owned event handler or component action:
const form = useFormContext<ApplicationInput>();
const copyContractor = () =>
    updateFormModel(form, (get, set) => {
        const name = get('name');
        if (name.trim()) set('insuredPersonName', name);
    });

// For a source-change event, explicitly stage the source and dependent fields
// in the same update callback. Use local variables for new intermediate values.
// For API results, map validated values after checking request relevance:
applyFormResponse(form, validatedResponse, (result, set, get) => {
    // Developer-selected, typed field paths only.
    if (!get('name').trim()) set('name', result.customerName);
});
```

The synchronous mapping reads pre-update field values, stages writes, skips unchanged fields and rejects overlapping parent/child paths. A thrown mapping applies no writes. Changed fields become dirty and are validated together; supply additional affected paths as the third argument to updateFormModel when validation relies on an unchanged field. Await the returned validation result if the action needs it. This is not a transaction or an authorization boundary, and individual RHF subscriptions can observe writes. A caller can bind source-change, button, reset or validated-response events explicitly without adding a global rule registry. Rendering conditions remain presentation-only. Automatic product dependencies must be explicitly authored and tested. See [ADR-033](../decisions/ADR-033.md).

<a name="dynamic-ui-interactions--configured-component-events-adr-034"></a>

### Configured component events (ADR-034)

Use optional `rules.events` in the active A101 configuration. Author common bindings with the owning screen's common fields; scoped product or tenant rules may declare `apply.events`. Same component/event pair uses the most specific selected binding. The compiler and server composer validate the actual renderer capability and local action allowlists. The common form tree emits normalized typed interaction facts after its normal RHF handlers; use `runAction(id, event)` to dispatch the owning screen's existing action, not a second event engine.

| Target                           | Supported events                   |
| -------------------------------- | ---------------------------------- |
| Configured text/date/email field | onChange, onBlur, onFocus, onClear |
| Configured select/radio field    | Also onSelect                      |
| Attached configured button       | onClick                            |
| Controlled expandable section    | onExpand, onCollapse               |

The explicit clear/selection event takes priority over generic change if both are configured. Focus is a native interaction; use conditions in the local handler if only specific inputs should trigger work. Model updates do not recursively trigger events. Read-only and disabled fields cannot dispatch. A101's copy, Life reset and premium calculation retain their existing behavior. The configured button descriptor is presentation-only; every enabled attached button has an explicit onClick binding in rules.events. Disabled, unconnected buttons may omit a binding. The synthetic lookup test demonstrates `apiAction`, invalidation on change, latest-read cancellation, validated mapping and two dependent updates; no new service endpoint is assumed. See [ADR-034](../decisions/ADR-034.md) for full examples and boundary decisions.
