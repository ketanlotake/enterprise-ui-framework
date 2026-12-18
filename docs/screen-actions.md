# Mandatory screen START, local operations and workflow navigation

Status: current V1 demo runtime contract. No new insurer API or persistent workflow state is introduced.

## Responsibility contract

| Owner | Responsibility |
| --- | --- |
| Workflow | START of business journey, initial screen, typed navigation outcomes, destination state eligibility, shared draft and protected completion |
| Screen definition | Stable ID, React component and mandatory START |
| Screen START | Prepare prerequisites, validate input, load necessary data; never an irreversible write |
| Screen/component hooks | Form validation, component operations, ordinary API queries and mutations |
| Services | Typed API transport and business service integration |
| Platform runtime | Entry lifecycle, loading, retry, cooperative cancellation, optional coordinated action helper |
| Backend | Authoritative permissions, validation, transactions and committed destination |

No API action registry in defineScreen, no mandatory destination IDs or navigation mode flags in action handlers, no new workflow DSL, dependencies or application JSON. Templates and tenant/product overrides stay in the existing typed hierarchy and cannot bypass mandatory business checks.

## Mandatory START

```tsx
import { defineScreen, noInitialization, type ScreenProps } from '@company/screen-engine';

function Example({input}:ScreenProps<string>) {
    return <p>{input}</p>;
}
export const definition=defineScreen({
    id:'example',
    Component:Example,
    START:noInitialization
});
```

All five numbered screens and the screen generator use this contract. The function is required both by TypeScript and runtime registration. Explicit noInitialization is a pure void operation with a synchronous ready path; it avoids a hydration-dependent loading flash where all prerequisites are already supplied.

For required initial data use a typed START function:

```tsx
type Data = { label:string };
function Example({startData}:ScreenProps<string, WorkspaceContext, Data>) {
    return <p>{startData.label}</p>;
}
const definition=defineScreen({
    id:'example',
    Component:Example,
    START:async ({input,workspace,signal})=>{
        // Use a real scoped read service, with cooperative cancellation.
        return loadRequiredData(input,workspace,signal);
    }
});
```

The second snippet is illustrative; WorkspaceContext and loadRequiredData are supplied by the caller. START may return synchronous or asynchronous typed data; startData is passed only after success. Non-no-op handlers run after commit, not during render. No-op renders immediately; even other synchronous handlers run through the committed entry lifecycle and may briefly show loading.

START runs once per mounted entry (including return to a previous screen), not on normal prop changes. Use entryKey for an explicit new business entry with the same screen ID. Retry repeats the original entry inputs. Scope changes remount the entry using screen/user/tenant/product/locale/permission identity. Callers must unmount or key a new entry when repeating the same screen for a different business purpose. Strict Mode may replay setup; handlers must be safe to repeat and read-only. AbortSignal is cancelled on exit; late results cannot update the old runtime. Shared query-cache reads follow TanStack Query's own lifetime and must not be cancelled indiscriminately if another consumer needs them. No automatic form reset or repeated writes on START.

Lazy preload caches module definitions, never START data or user context. The actual START is executed on entry, not on preloading. Initial Next.js route and dashboard streaming still use existing Suspense boundaries.

## Implemented screen lifecycle

| Screen | START |
| --- | --- |
| A101 | initializeRegistration; START uses authorized saved model when present, otherwise scoped defaults. React Hook Form mounts after START. |
| A102 | Check the supplied review snapshot and prepare payment frequency facts |
| A103 | Check receipt ID |
| A104 | Explicit noInitialization; authorized count stays streamed from server |
| A105 | Fetch required customers through the scoped getCustomers read with the entry AbortSignal |

Loading -> ready/error. On error the generic runtime renders a safe message and explicit Retry; on success the screen renders with original live input and typed startData. No irreversible operation belongs in START.

## Navigation belongs to workflow

The application uses existing workflow.ts as a small typed transition function, not a new framework engine. startApplication initializes the journey; ApplicationWorkflow supplies shared form state and installs the backend-acknowledged screen. Screens dispatch outcomes, optionally including a condition-selected destination.

```ts
dispatch({type:'REGISTRATION_COMPLETED', data});
dispatch({type:'BACK'});
dispatch({type:'SUBMISSION_RESULT', result:{status:'success',receipt}, snapshot});
```

A101 validates locally before emitting its event. The workflow freezes the snapshot. A102 owns acknowledgement and API mutation; the workflow accepts completion only for the current reviewed snapshot with a nonempty receipt. Edit/back restores the draft; receipt details cannot re-enter submission. For persisted navigation, guards in the owning workflow verify that the acknowledged screen is compatible with its business state. UI-only routing can use pure transition guards. Existing application has no extra medical or approval screen; no hypothetical route is registered. Reusable nested subflows and a generic workflow registry remain deferred until a real second journey needs them.

### Persisted navigation is dynamic by convention

A screen action declares execution (and optional loading), not a navigation mode or mandatory destination. It may select a destination in its executable handler using validated form values, query results, prior-screen facts or scope. For example, the existing A101 NEXT handler binds `execute` to `validateAndContinue`, which emits `REGISTRATION_COMPLETED` with validated data. No `navigation.type`, `nextScreenId` configuration, or static action-to-screen mapping is required.

The actual A102 BACK handler now has two conditional destinations: A101 for editable review and A103 for read-only completed receipt detail. It emits an existing operation with the optional `screenId` selected in the handler:

```ts
await dispatch(
    state.step === 'completion'
        ? { type: 'BACK_TO_COMPLETION', screenId: SCREEN_IDS.completion }
        : { type: 'BACK', screenId: SCREEN_IDS.registration },
);
```

The workflow sends `{ workflowId, version, action, data, requestedScreenId? }`. If a screen action omits `screenId`, no target is added and the existing backend-selected route is used. If the action selects a destination, the backend independently checks its eligibility against the current state before committing; a different or ineligible destination is rejected. It responds with the existing `screenId`, version, optional receipt and server-composed view. `ApplicationWorkflow.persist(event)` checks the exact acknowledgement, the optional selected screen and semantic state eligibility before accepting the checkpoint. It installs the returned view and navigation state together. No browser-controlled authorization, new mode or extra request. See [ADR-030](decisions/ADR-030.md).

The demo still supports A101–A103; the actual conditional BACK action reuses these existing permitted transitions. Additional branches require a registered destination with compatible entry state and authoritative service permission, not another framework configuration category. Direct entry/resume is separately authorized: an opaque workflow ID resolves only the committed current screen and model. See [ADR-031](decisions/ADR-031.md).

## Ordinary component API calls

Use React hooks or TanStack Query directly for independent operations when appropriate, without registration in defineScreen or the workflow. A105 START and CustomerSearchComposition use the same scoped getCustomers read; the composition uses apiAction (built on resultAction), local state and ActionRegion for cancellable refresh. Product-specific premium/rate operations remain disabled pending approved service contracts. For a future premium component, use a scoped mutation, input validation, stale-result protection and disabled conflicting controls; do not invent financial values.

```tsx
const premium=useMutation({mutationFn:premiumService.calculate,retry:false});
// Illustrative only, real service required.
<ActionRegion busy={premium.isPending} label="Calculating premium…">
    {/* Existing fields and validated result */}
</ActionRegion>
```

## Typed API actions

Use [defineEndpoint](../framework/http-client/src/browser.ts) in browser data access for method,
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
})
```

Input is captured at execution, not render time. The API validates its request and raw response,
then the pure screen mapper can rename, filter or derive values. For a response already in the
required shape omit mapResponse. apply receives only the inferred mapped output and may update
mounted screen state, explicit React Hook Form fields via applyFormResponse, or a workflow-owned
result via its existing setter. Use a validated snapshot and isCurrent for input-dependent results;
do not apply stale or aborted values or interpret a mapper as business authorization. No new
state store, API registry, query cache or workflow controller. Independent operations may still
use TanStack Query with the shell's no-retry/no-retained-result policy. Do not wrap a committed
Server Action transition in a new HTTP API, and do not invent premium or rate endpoints.

## Optional coordinated actions

useScreenActions({ACTION:{execute,loading}}) remains an optional helper for coordinated screen actions. It provides typed keys, synchronous duplicate lock, safe error state, AbortSignal and stale completion protection. execute may return a typed result or a promise. run(id) retains its boolean result; runResult(id) returns success with the inferred value, or busy, obsolete, or error. resultAction applies a validated result only if the signal is live and its optional isCurrent check passes. Opt in to latest-read only for a read; the same read can supersede itself and cancelRead invalidates it. Writes keep the synchronous exclusive lock. See [dynamic UI interactions](dynamic-ui-interactions.md). isExecuting() checks the synchronous lock inside event handlers. Ordinary React event handlers and TanStack Query operations need no wrapper.

| Mode | Rendering convention |
| --- | --- |
| none | No indicator; lock still applies |
| button | Default; disabled button with processing label or spinner |
| section | ActionRegion at a named target |
| screen | ActionRegion at screen level and explicit disabling of conflicting controls |

ActionRegion exposes a status and aria-busy; it is not an automatic modal overlay or authorization mechanism. Caller binds disabled controls. A101 uses the helper for NEXT/CLEAR; A102 uses it to coordinate a single confirmed write and receipt outcome; A105 uses apiAction with the existing customer read service and local state. Unmount aborts the controller signal but does not roll back a server write. Backend idempotency remains open; no automatic write retry.

## Verification

Tests cover missing START, no-op fast path, async gating, retry, stable re-render, scope cancellation, lazy preload vs actual entry, action locking, regional status, workflow outcome guards and obsolete receipts. Existing integration and browser regression tests remain required. Run pnpm verify:layout, pnpm verify:docs, pnpm verify:config, pnpm lint, pnpm typecheck, pnpm test:core, pnpm test and pnpm build. Historical introduction: PR #9. Check the exact current revision's CI for evidence; this guide is not a test result.

## Conditional response-driven behavior

See [conditional screen flow](conditional-screen-flow.md). The workflow selects an ordered guarded transition from typed submission results; an unconfirmed response stays on A102 with a safe message. A102 applies optional entry presentation after START, and A105 recomputes local conditional presentation after scoped query refresh.

Current hybrid journey: the mandatory START lifecycle remains, while Next's Server Action returns a server-selected destination view only after committed persistence. The former custom lazyScreen/preloadWhenIdle wrapper is removed; native Next/React loading applies. See [ADR-017](decisions/ADR-017.md).
