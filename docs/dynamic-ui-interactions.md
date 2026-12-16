# Dynamic UI interactions

Current task branch implements ADR-022. Existing Spring Boot and OpenAPI contracts are unchanged.

| Need | Existing owner / new capability |
| --- | --- |
| Scoped navigation | Workflow calls selectScopedTransition(facts, scope, ancestry, rules). Child+product wins over child, ancestor, product and common. No match means stay/reject explicitly. |
| Local history and repeat | startScreenHistory, visitScreen and backScreen retain cloned entry inputs and issue a new entryKey. ScreenRuntime remounts and runs START on changed key. |
| Action result | runResult returns success/value, busy, obsolete or error. Existing run remains boolean. resultAction executes typed service, checks signal and relevance, applies synchronously. |
| Dependent reads | mode latest-read explicitly for reads; cancelRead on dependency change; stale successes and failures are obsolete when isCurrent returns false; use separate controllers for independent operations. Never automatically retry or cancel a persisted write as rollback. |
| Dynamic rules | ConditionalPresentationSpec.dynamicFields opts specific field IDs into required=true, intersected options, tighter bounds and validation messages. Rule components may be a pure function of typed facts. |
| Field updates | applyFormResponse maps a validated response via a typed setter. Choose explicit resetField/setValue/clearErrors policies; do not blindly spread a response into the form. |
| Validation | Use configuredFieldIssues with the effective configuration at validation time, plus RHF/Zod. Presentation alone is not validation. Use trigger(names) for section checks. |
| Field errors | applyFieldErrors maps recognized service codes to developer-owned field paths/messages. Unknown codes require a safe root error. No raw service text or raw paths. |
| Optional content | ConditionalComponent/ConfiguredOrder and existing composition slots; only optional registered content. Never hide required controls. |
| Leave protection | Existing beforeunload hook is now connected to A101 dirty state. Controlled ConfirmationDialog remains the in-app leave pattern; no global router interception. |

## Working examples

A105 customer refresh uses resultAction to apply typed existing API data only while mounted; existing response-driven presentation remains. A101 Life fields use opt-in rules for the same conditional requiredness already present in the product Zod schema. Financial buttons remain disabled in the actual portal pending approved service contracts; A101 Calculate premium can execute a supplied UI adapter in integration tests. The screen action uses the existing bounded read controller and a validated response, and updates the Policy summary without modifying configuration.

Storybook Platform/Dynamic interactions is an isolated UI-only example, not a business screen or API. It demonstrates a mock validated lookup, response-derived dropdown choices, explicit invalidation, section validation, recognized errors, local skip/back history and repeated entry keys. No fake financial quote or committed workflow.

## Scope boundaries

The application journey still uses the original NEXT/BACK/SUBMIT acknowledgement destinations. The local history functions do not authorize any route or persist data. Actual multi-screen business branching needs an approved workflow/contract; no backend work in this phase. Nested persisted workflows, route-wide leave handling, live uploads and session/offline policies remain separate use cases. See future-scope.md.

## Current-screen resilience follow-up

- START and explicitly read-only latest-read actions default to a 30-second timeout; override with startTimeoutMs or timeoutMs. START is initialization only, not a persisted write. Timeouts release the UI, abort the signal and suppress late results; explicit retry remains available. Mutations do not acquire automatic timeouts or retries from the screen engine.
- On dependency change, cancelRead and clearError for the affected action; use applyFieldLifecycle with an explicit retain or clear policy and clearError only for inapplicable errors. Requiredness and applicability remain the screen schema's responsibility. Do not globally unregister fields or infer business rules from visibility.
- applyFieldDefault requires caller evidence that the field is registered, plus pristine and untouched state; the helper does not rely on private React Hook Form internals.
- A101 makes its input region inert during actions and focuses an available invalid field after validation opens the panels. The screen runtime isolates rendering failures with safe feedback; it does not automatically replay actions or reset drafts.
- Cancelled document uploads release the local wait even if the service ignores cancellation. They still require explicit reconciliation; a late acknowledgement does not update the UI.

The dependency and field-lifecycle example is synthetic. Production applicability mappings and actual iPad/focus/performance acceptance require separate evidence.

The calculation result is scoped to the mounted journey and its validated input key. Changes and Clear invalidate it; late or malformed responses cannot populate the summary. A102 displays the matched result after committed NEXT, with no extra calculation request. No durable insurer result or production API is implied.

## Screen-owned response composition (ADR-027)

A101 Life supplies the matched, validated calculation status to existing declarative presentation for its action label/disabled state; stale input keys reset the facts. A105 selects one of its authorized registered template IDs and swaps table/empty/error content using the validated customer read. The parent composition owns filter and refresh state so local layout changes do not reset it. No generic runtime registry or insurer API has been introduced. See [ADR-027](decisions/ADR-027.md).
