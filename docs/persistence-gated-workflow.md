# Persistence-gated application workflow

Status: development implementation; CI and review required. H2 file storage is for synthetic demo data, not an approved production database.

## Rule

No business-screen transition inside A101–A103 is applied in the client until the server acknowledges the committed workflow ID, version and destination. Client-only layout tabs are not screen transitions. Leaving the application via unrelated shell navigation is not guarded by this change.

## Input → execution → output

| Stage | Source | Responsibility |
| --- | --- | --- |
| Screen action | A101/client/actions.ts or A102/client/actions.ts | Validate form, or request BACK/SUBMIT |
| Runtime | workflows/application/client/ApplicationWorkflow.tsx | Send workflow ID, current version and action; block duplicate in-flight operations |
| BFF | composition/workflow-action.tsx | Next Server Action, same-origin, scope authorization and schema validation |
| Adapter | services/data-access/src/server.ts | Authenticated upstream request |
| Backend | WorkflowController.java, WorkflowService.java | Independently authorize, validate data and allowed transition, lock checkpoint and commit |
| Response | compose-application-screen.tsx | Acknowledgement, destination configuration and server-selected React screen and section slots |
| Client | ApplicationWorkflow.tsx | Validate acknowledgement, install active view/configuration together, supply interactive state and execute START |

A101 NEXT stores the full validated draft and confirmation position together. A102 BACK/EDIT stores the return position before restoring the draft. SUBMIT finalizes the stored draft, not client-supplied replacement data. Completion and read-only details transitions persist their position. Failed responses leave the screen mounted. A replay of the immediately previous operation with the same version/action (and same NEXT data) returns the existing acknowledgement; stale or invalid transitions return 409. The database is scoped to tenant, product, user and workflow ID.

Completed workflow records appear in the customer list/count. The legacy direct application endpoint still exists for API compatibility and remains a separate in-memory demo path. Do not treat it as durable submission.

## Local database

Default: `jdbc:h2:file:./workspace-workflows`, relative to backend process working directory. Override using WORKFLOW_DB_URL, WORKFLOW_DB_USER and WORKFLOW_DB_PASSWORD. Tests use an in-memory database. Never use real customer data. Production needs reviewed migrations, encryption, secrets, backups, retention and an approved database.

## Active-screen resolution

Initial page calls resolveApplicationEntry(scope), which returns shared policy, ancestry, scope and A101 only. After a committed backend transition, the existing BFF workflow service calls resolveApplicationScreen(context, acknowledgement.screenId) locally and attaches the result as screen. Components, template and ordered composition belong only to that destination; A103 has an empty composition. No extra browser or upstream configuration HTTP request is introduced. The client validates the serialized configuration and matching screen ID. A failed configuration response leaves the previous screen visible; the same operation may be replayed with the same version and data to recover the committed transition. Refresh recovery is separately tracked as OPS-09.

Whole-journey resolution remains a verification helper for parity tests, not the runtime page or transition path. The Spring Boot response is still an acknowledgement (including committed payment frequency for START); the BFF enriches it before returning to the browser.

## Remaining work

- Resume a committed workflow by ID after reload or browser close; see [OPS-09](future-scope.md). Deferred by owner decision. No browser data storage.
- Replace or retire legacy direct submission; define production transaction boundaries and idempotency history.
- Add branch-dependent server destinations, business workflow authorization, external navigation policy and cross-tab recovery. Current workflow is the fixed registration/confirmation/completion demo.

## Server composition boundary

Initial page selects the product host and creates the registration React tree on the Next server. The browser does not map a section plan to screen components. The screen action uses a single Server Action POST; it reauthorizes independently, invokes the same workflow service, then composes only the acknowledged destination. The returned React Server Component payload contains the selected screen entry and ordered section islands, plus the validated configuration and checkpoint. Client workflow retains mounted form state and product-specific interactive bindings; screen islands obtain that state through the client provider. Template layout, tabs, actions and field interactivity remain client-side. A102 START consumes the backend's committed payment fact; A103 requires the committed receipt. The legacy JSON transition endpoint remains available for API consumers; it is not used by the browser journey.

The Server Action is not a second navigation request and does not return JSX through JSON. No browser persistence is introduced. Recovery on refresh remains OPS-09. The RSC transport and latency require actual production build and browser CI evidence.
