# Application runtime — file-wise walkthrough

Current demo flow for /alpha/life/application (other valid scopes resolve their own policy). For the detailed A101 trace with example objects, component trees and debugger watches, see [A101 execution walkthrough](a101-execution-walkthrough.md).

1. Next.js route/layout under `workspace/apps/portal/app/[tenant]/[product]` receives tenant and product. Portal context/session code resolves the authenticated demo workspace and required permissions; URL parameters are not authority.
2. `workspace/apps/portal/src/application-composition.tsx` selects a product host. `src/variants/life.tsx` and `health.tsx` register product components, summary and defaults.
3. Before product-host selection, the authorized server route resolves tenant policy, inherited component slots and presentation through `workspace/tenants/catalogue/src/manager.ts`. `hierarchy.ts` resolves policy; `component-configuration.ts` and screen-local indexed layers resolve presentation. `src/variants/shared.tsx` binds the supplied immutable snapshot to executable product components and validation.
4. `workspace/screens/application-workflow/src/model.tsx` binds variant schema to product and tenant rules. `index.tsx` owns each mounted workflow's form, accordion state and typed navigation state. Configuration cache shares metadata, never customer drafts.
5. `framework/client/screen-engine/src/ScreenRuntime.tsx` runs mandatory START and gates readiness with execution context; noInitialization renders immediately when prerequisites are already prepared. A101 uses workspace business templates and framework design-system controls, with common domain sections and product-specific fields. The component provider resolves stable IDs; the screen template provider consumes the server-resolved template configuration. The workspace registry renders the selected frame, layout and action slots without changing workflow state.
6. A101 Next validates with React Hook Form and Zod, reveals invalid panels, or emits REGISTRATION_COMPLETED. The workflow deep-clones/freezes a review snapshot using `workflow.ts` and chooses the next screen. No application API call at this stage.
7. A102 renders that snapshot. Edit restores the draft and resets confirmation. The screen owns the submission mutation; Submit requires acknowledgement and uses a synchronous in-flight guard. The receipt outcome is dispatched to the workflow. Only the reviewed snapshot is sent.
8. `workspace/services/data-access/src/index.ts` calls the Next.js application API. Its route calls the BFF request pipeline, permission/origin/JSON validation and stateless service in `workspace/apps/portal/src/services.ts`. Configured field constraints are checked on the server; request context stays request-local.
9. The server data adapter calls Spring Boot. `ApplicationService.java`, tenant catalogue and `ComponentPolicy.java` check applicable rules. The demo adds a sample customer to the scoped repository and returns a receipt ID.
10. A103 appears only after a receipt. The scoped customer query is invalidated. Receipt details reuse A102 in non-editable mode. Errors stay in confirmation; the UI asks the user to check whether submission was saved before retrying.

The demo does not implement durable application storage or server-side idempotency, real identity federation or insurer quote processing. See [architecture](architecture.md) and [screen specifications](screens/README.md).

See [screen template resolution](screen-templates.md) for inheritance and renderer ownership.

## Current configuration delivery

After requirePermission/requireContext succeeds, the server route invokes the configuration adapter. Application composition receives the A101–A103 snapshot; dashboard/search receive only the respective screen snapshot. Client hosts resolve component slots from supplied ancestry and policy; they do not load full business catalogues. See [typed configuration flow](typed-configuration.md).

See [mandatory START and navigation](screen-actions.md) for the current screen lifecycle, A105 query reuse and screen-local API ownership.
