# Screen-local actions and loading

Status: V1 feature implementation; CI and owner review required. No new business API or persisted workflow state is introduced.

## Purpose

Keep ordinary React screens self-contained. A business action may be synchronous, asynchronous, a service call or a validated navigation operation. The screen owns its action functions and local UI; the existing workflow owns shared form data, validated snapshots and receipt transitions. The platform owns a small reusable action lifecycle. No central list of all screen actions, new workflow engine, custom DSL or application JSON is needed.

## Public API

`useScreenActions({ ACTION: { execute, loading } })` from `@company/screen-engine`. The action ID is inferred from the local map. Each execute function receives an AbortSignal and returns void or Promise<void>. Default loading is button. Call run(id) from the user event; it returns true on successful handler completion, false on duplicate, failure or stale completion. A domain validation failure handled within the function is not an infrastructure error. Unknown IDs and empty section targets are developer errors.

```tsx
const actions = useScreenActions({
    CALCULATE_PREMIUM: {
        execute: async (signal) => {
            // Example only: requires an approved insurer API and service.
            const quote = await premiumService.calculate(input, signal);
            if (!signal.aborted) setQuote(quote);
        },
        loading: { type: 'section', target: 'section.premium' }
    }
});

// Render at the actual target; no DOM scanning or central registry.
<ActionRegion busy={actions.isLoading('section', 'section.premium')}
              label="Calculating premium…">
    {/* Existing fields and result */}
</ActionRegion>
<AppButton disabled={actions.busy}
           onClick={() => void actions.run('CALCULATE_PREMIUM')}>
    Calculate premium
</AppButton>
```

The example is conceptual: premiumService is not present and insurer calculation is not connected. Do not invent financial values. Actual A105 refresh demonstrates section loading with an existing read endpoint.

| Loading | Rendering convention |
| --- | --- |
| none | No progress indicator; concurrent action guard still applies |
| button (default) | Disable conflicting buttons and show an executing label or spinner |
| section | Render ActionRegion at the named target; leave unrelated controls usable when safe |
| screen | Render ActionRegion at screen level and disable all conflicting screen controls |

ActionRegion displays an accessible status and aria-busy, preserving existing content; it does not automatically disable descendants, trap focus or block shell navigation. The screen developer explicitly binds disabled controls using busy and domain guards. Do not rely on loading UI for authorization or business integrity.

## Lifecycle

Ready -> executing -> ready/error. A synchronous ref lock prevents rapid double taps before React rerenders. State and lock are per mounted hook instance. An error releases the lock and exposes only the action identifier; provide safe business-specific UI messages, not raw exceptions. Unmount aborts the signal and ignores stale controller completions. Handlers must pass the signal to cancellable work or check it before applying late results; this cannot roll back a server write. The current mutation/refresh adapters retain their existing query lifetimes and cancellation behavior. Do not auto-retry writes. Backend idempotency remains open.

Initial route and lazy screen loading remain Next.js/Suspense responsibilities; component queries remain TanStack Query. No artificial delay or duplicate loading engine. A101/102 retain the existing shared workflow and its protected transitions.

## Implemented examples

| Screen | Action | Execution | Loading |
| --- | --- | --- | --- |
| A101 | NEXT | RHF validation and immutable review snapshot | button label |
| A101 | CLEAR | Reset scoped defaults | none |
| A102 | SUBMIT | Existing BFF/Spring Boot write; receipt required | screen |
| A105 | REFRESH | Existing scoped customers query refetch | section: results |

The A102 existing submit function handles domain/API failures itself; mutation error is shown separately from unexpected action exceptions. The existing synchronous submission guard remains defense in depth. All authentication, backend validation, scope resolution, lazy imports and configuration generation are unchanged.

## Developer checklist

1. Define only business-relevant actions in the screen or its owning component; ordinary local React handlers may remain direct.
2. Supply a typed handler using existing services; select a loading presentation only if the default is unsuitable.
3. Bind the button and actual region, disable conflicting actions, and provide an understandable error message.
4. Test success, failure, duplicate execution, stale completion and business-specific navigation/validation.
5. Do not register actions for trivial UI interactions or move business logic to the generic engine.

## Verification

Unit/component tests in framework/client/screen-engine/src/screen-actions.test.tsx cover duplicate locking, region matching, failure/retry, instance isolation, abort and accessible status. Existing workflow regression tests must pass. Run pnpm verify:layout, pnpm verify:docs, pnpm verify:config, pnpm lint, pnpm typecheck, pnpm test and pnpm build; CI evidence is tracked in the PR. No local full build or browser verification is claimed.
