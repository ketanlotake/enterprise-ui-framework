# Response-driven workflow and conditional screen presentation

Status: merged in PR #11; full CI passed.

## Ownership and execution

A screen emits a typed, validated outcome and may select an optional destination using conditions in its executable action. For UI-only transitions a pure guard selects the first matching transition. For persisted transitions the backend checks any screen-selected destination before commitment and acknowledges the actual destination and the owning workflow verifies its semantic state compatibility before the UI installs it. No navigation-mode configuration is required. If no match exists, the caller must explicitly stay or reject. An unconditional transition belongs last. No new workflow registry, DSL, persistence engine or generated files.

The existing typed screen input carries the workflow-owned data required for the entry. START loads or derives typed prerequisites. Ordinary React Hook Form and TanStack Query continue owning live local values and API responses. Do not copy whole responses into shared workflow state; pass only the facts another screen actually needs.

Static hierarchy resolution is unchanged: common -> product -> each ancestor tenant -> ancestor/product. Apply optional local conditional rules over the effective static configuration in the same order, with declaration order breaking ties within a scope. Rules from unrelated scopes are not executed. Re-evaluate from the original static base each time; never use last dynamic output as the next base. No dynamic data is put in shared caches or server metadata.

## Conditional workflow

```ts
const target=selectTransition(result, [
    {when:r=>r.status==='success' && r.receipt.id.trim().length>0, target:'completion'},
    {target:'confirmation'}
]);
```

Actual application flow: A101 validates and emits registration data; the workflow freezes its snapshot. A102 submits to the existing BFF, dispatches SUBMISSION_RESULT (success receipt or unconfirmed), and the workflow accepts completion only for the active snapshot and nonblank receipt. Failed or malformed responses stay on confirmation with a safe warning; obsolete responses are ignored. No auto-retry of writes. There is no real medical eligibility API or extra review screen. A102 BACK now chooses A101 for editable review or A103 for completed receipt details using the same handler. Future persisted branches use the same acknowledged-destination protocol without an extra navigation mode; the service and workflow must support the destination and its state prerequisites. See [ADR-030](decisions/ADR-030.md).

## Entry presentation

```ts
defineScreen({
    id: SCREEN_IDS.confirmation,
    Component: ConfirmationScreen,
    START: ({input})=>({payment:input.state.snapshot.payment}),
    presentation:{
        ancestry:workspace=>tenantPath(workspace.tenantId),
        ids:['field.confirmed'],
        rules:[{
            when:({input,startData})=>input.state.step==='confirmation' && startData.payment==='annual',
            components:{'field.confirmed':{description:'Review the annual payment frequency before confirming.'}}
        }]
    }
});
```

Excerpt of A102. The runtime applies the rules after successful START; each server-composed screen uses its owning definition's presentation. The current input may change without rerunning START. The normal acknowledgement, snapshot validation, and permission checks are unchanged.

## Live response presentation

A105 START returns customers from the scoped getCustomers read. CustomerSearchComposition owns the mounted results and REFRESH action, passing the latest status and count to ConditionalPresentation. Rules belong to the A105 executable screen, not a server-side configuration list. When a successful response contains zero customers, search is disabled and a helper message is shown; Delta-12 Life receives policyholder wording. Refresh uses the existing read API; a nonempty response restores the inherited presentation. A failed refresh is not treated as an empty result.

```ts
const presentation={
    ids:['field.filter'],
    rules:[
        {when:({backend})=>backend.status!=='error'&&backend.count===0,
         components:{'field.filter':{disabled:true,description:'No customers are currently available. Refresh to check again.'}}}
    ]
} as const satisfies ConditionalPresentationSpec<CustomerPresentationFacts>;
```

A rule may also declare tenantId and/or productId. Form and backend conditions use the same ConditionalPresentation boundary and ScreenFacts<Form, Backend> contract. Keep facts in mounted screen state, subscribe only to relevant fields with useWatch, and project validated API response facts. Denial-only guards run after hierarchical presentation rules, so more specific presentation overrides cannot undo an active guard.

## Safety and limits

Supported generic dynamic properties: label, description, order, columns, variant, disabled, and explicitly opt-in visible. ADR-022 adds opt-in dynamicFields for tightening requiredness, options, numeric/string bounds and validation messages. Pure computed patches may project validated facts. Only controls that consume these properties respond; existing template order may take precedence. Visibility cannot hide mandatory components and cannot reveal statically hidden controls; static read-only/disabled cannot be enabled dynamically. Runtime checks reject unknown local IDs and unsupported properties. Keep the rule allowlist limited to actual screen metadata IDs; tests verify the implemented examples. Do not use dynamic UI to set authorization, defaults, read-only values or rewrite API payloads. Opt-in field constraints can only tighten static requirements; validate effective constraints in the owning form/action and keep authoritative contract checks. Business-sensitive dynamic requirements must be implemented and validated by the owning form schema and authoritative backend; use ordinary React composition for registered structural/layout changes, not arbitrary runtime renderer injection. UI controls are not security gates. Pure predicates must not mutate input, call services, or perform side effects.

Current runtime shares only static source definitions and indexes and never serializes rule functions through server components. Dynamic results exist only within the mounted screen/component. Existing abort and obsolete snapshot protections apply. Do not treat an unconfirmed write as a definite failure; durable idempotency and reconciliation remain separate work.

## Verification

New core tests cover guard order/no match, hierarchy precedence, unrelated scopes, static protection, reversal and invalid patches; runtime tests cover START and changed input; component tests exercise scoped customer START plus refreshed API data and declared target IDs. Existing build, Storybook, E2E and performance gates remain required. Local full build/browser verification is not claimed.

## Combined screen facts

A101 Life watches only the policy currency. Its product-owned workspace/products/life/src/presentation.ts hides the optional cross-rate row unless AUD is selected. The cross-rate field is already optional in both validation contracts; its numeric validation applies only to AUD. Values are retained during toggles, and the existing review projection omits an inapplicable cross rate. This is UI presentation, not a new insurance eligibility rule.

A105 combines the local search filter with the real customer API count/status. The optional Clear search action is visible only when the filter is nonblank and the latest successful response has customers. Pending/error responses hide it. No fake insurer API or premium calculation has been added.

Use ConditionalComponent for explicitly optional custom controls and their layout slots. Dynamic visibility remains opt-in via optionalVisibility; mandatory and statically required components cannot be hidden by the resolver. Guards accept only visible:false and disabled:true and are recomputed from the immutable base on every facts change. Form values are not automatically erased; applicability, normalization and requiredness belong to the corresponding client and backend contracts.

## Product UI provider

createProductUiProvider replaces createProductHost. It supplies executable product-specific interactive bindings to ApplicationWorkflow; it does not own navigation, persistence, screen composition or the server configuration catalogue. The product-ui-provider.tsx file and active references are renamed. Existing Life/Health validation and product coverage variants are unchanged.

See [dynamic UI interactions](dynamic-ui-interactions.md) for the new typed action and response patterns.
