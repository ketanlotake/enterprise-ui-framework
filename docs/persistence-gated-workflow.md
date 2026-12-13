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
| Response | compose-application-screen.tsx | Acknowledgement and server-selected React screen and section slots |
| Client | ApplicationWorkflow.tsx | Validate acknowledgement, install active view, supply interactive state and execute START |

A101 NEXT stores the full validated draft and confirmation position together. A102 BACK/EDIT stores the return position before restoring the draft. SUBMIT finalizes the stored draft, not client-supplied replacement data. Completion and read-only details transitions persist their position. Failed responses leave the screen mounted. Uncertain writes retain the exact request and action; the screen becomes inert until the user explicitly retries the original operation or reloads. A definite initial validation rejection allows correction. A replay of the immediately previous operation with the same version/action (and same NEXT data) returns the existing acknowledgement; stale or invalid transitions return 409. The database is scoped to tenant, product, user and workflow ID.

Completed workflow records appear in the customer list/count. The legacy direct application endpoint still exists for API compatibility and remains a separate in-memory demo path. Do not treat it as durable submission.

## Local database

Default: `jdbc:h2:file:./workspace-workflows`, relative to backend process working directory. Override using WORKFLOW_DB_URL, WORKFLOW_DB_USER and WORKFLOW_DB_PASSWORD. Tests use an in-memory database. Never use real customer data. Production needs reviewed migrations, encryption, secrets, backups, retention and an approved database.

## Active-screen resolution

Initial page calls resolveApplicationEntry(scope), which returns shared policy, ancestry, scope and A101 internally. Only the product presentation values and composed view cross the RSC boundary. After a committed backend transition, the Server Action calls resolveApplicationScreen(context, acknowledgement.screenId) locally. The server consumes the resolved composition, section ordering and section labels and selects the destination React slots. No standalone screen, composition plan or configuration snapshot is returned to the browser. The active view carries component and template properties needed by its interactive islands, not the configuration catalogue.

The client strictly validates acknowledgement metadata (workflowId, version, screenId, receiptId). START facts, such as committed payment frequency, are passed inside the view. The separate JSON transition API returns the backend acknowledgement only; it does not resolve a screen. No extra browser or upstream configuration request is introduced. A failed server composition leaves the previous screen visible; matching committed operations can be replayed. Refresh uses the scoped checkpoint described below.

Whole-journey aggregation exists only in workspace/tests/configuration-fixture.ts; production resolution is single-screen only.

## Remaining work

- Production checkpoint expiration, retention, migration, long-term idempotency and cross-device recovery require business and operations approval.
- Replace or retire legacy direct submission; define production transaction boundaries and idempotency history.
- Add branch-dependent server destinations, business workflow authorization, external navigation policy and cross-tab recovery. Current workflow is the fixed registration/confirmation/completion demo.

## Server composition boundary

The lightweight portal composer registry delegates to the owning screen's server/compose.tsx. Initial page selects the product UI provider and creates the registration React tree on the Next server. The browser does not map a section plan to screen components. The screen action uses a single Server Action POST; it reauthorizes independently, invokes the same workflow service, then composes only the acknowledged destination. The returned React Server Component payload contains the selected screen entry and ordered section islands with their required provider props, plus the checkpoint. The client workflow owns navigation and the committed review snapshot; A101 owns its form while mounted and restores the draft and panel state after a successful BACK/EDIT. Product-specific interactive bindings use the selected coverage renderer token and presentation props rather than the composition plan. Template layout, tabs, actions and field interactivity remain client-side. A102 START consumes the backend's committed payment fact; A103 requires the committed receipt. The JSON transition endpoint returns an acknowledgement only; it is not used by the browser journey.

The Server Action is not a second navigation request and does not return JSX through JSON. No browser persistence is introduced. Reload resumes the committed position. Uncommitted keystrokes are not persisted. The RSC transport and latency require actual production build and browser CI evidence.

The old client materialization and idle screen preload helpers are removed. Browser data access retains reads, while navigation writes use the Server Action. Compatibility JSON routes remain explicitly separate. See [ADR-017](decisions/ADR-017.md).

## Authorized recovery (ADR-019)

The first NEXT attempt writes the opaque workflow UUID to the application URL query using replaceState; no draft, credential or business facts are persisted in browser storage. Subsequent reloads authorize the requested tenant/product and application:create permission, then GET the checkpoint from Spring Boot at /api/v1/{tenant}/{product}/workflow-transitions/{workflowId}. The database query is scoped to the authenticated user, tenant, product and UUID. Missing or unauthorized IDs return a generic unavailable route; a first attempt which never committed has no record to resume. Remove the query to start a new application deliberately.

The Next server validates the checkpoint (version, step/screen consistency, receipt, payload), resolves only its active screen and composes it. The client initializes its workflow checkpoint and immutable review/draft from that committed snapshot, including read-only details. Each resumed screen still executes its own START. Back to registration restores the last committed form, not unsaved changes. A workflow may have advanced in another tab; stale writes conflict and reload obtains current state. No automatic write retry or speculative navigation.

During an uncertain response the mounted runtime retains the exact version/action/payload and provides Retry saved operation. Repeated network failure leaves recovery available. A replay after a commit returns the same acknowledgement. The legacy direct application endpoint is deprecated in OpenAPI and still available for compatibility, not used by the journey. The backend product rule validates Life payload presence, options, date and applicable numeric fields on NEXT/SUBMIT/direct legacy creation; this tightens previously invalid demo inputs.
