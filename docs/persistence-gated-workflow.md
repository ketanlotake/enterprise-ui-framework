# Persistence-gated application workflow

Status: development implementation; CI and review required. H2 file storage is for synthetic demo data, not an approved production database.

## Rule

No business-screen transition inside A101–A103 is applied in the client until the server acknowledges the committed workflow ID, version and destination. Persisted navigation is response-driven by default: there is no navigation type or separate action-to-destination configuration. A typed screen event may propose an optional destination selected by a condition; the backend validates it before committing. Client-only layout tabs are not screen transitions. Leaving the application via unrelated shell navigation is not guarded by this change.

## Input → execution → output

| Stage | Source | Responsibility |
| --- | --- | --- |
| Screen action | A101/client/actions.ts or A102/client/actions.ts | Validate form, or request BACK/SUBMIT |
| Runtime | workflows/application/client/ApplicationWorkflow.tsx | Send workflow ID, current version and action; block duplicate in-flight operations |
| BFF | composition/workflow-action.tsx | Next Server Action, same-origin, scope authorization and schema validation |
| Adapter | services/data-access/src/server.ts | Authenticated upstream request |
| Backend | WorkflowController.java, WorkflowService.java | Independently authorize, validate data and allowed transition, lock checkpoint and commit |
| Response | compose-application-screen.tsx | Acknowledgement and server-selected React screen and section slots |
| Client | ApplicationWorkflow.tsx | Validate acknowledgement and destination eligibility, install active view and navigation state together, supply interactive state and execute START |

A101 NEXT stores the full validated draft and confirmation position together. A102 BACK/EDIT stores the return position before restoring the draft. SUBMIT finalizes the stored draft, not client-supplied replacement data. Completion and read-only details transitions persist their position. Failed responses leave the screen mounted. The UI retains the exact uncertain operation and offers explicit retry using the existing replay contract. Reloading a URL with an opaque workflow ID reads the last committed checkpoint. A definite initial validation rejection allows correction. During an uncertain write, the application view is inert, but shell navigation remains available. Reloading or leaving loses the mounted pending operation and unsaved edits; reopening the workflow URL reads the authoritative committed position and model. If the first attempted save did not commit, there is no checkpoint and the URL is not found. A replay of the immediately previous operation with the same version/action (and same NEXT data) returns the existing acknowledgement; stale or invalid transitions return 409. The database is scoped to tenant, product, user and workflow ID.

Completed workflow records appear in the customer list/count. The legacy direct application endpoint still exists for API compatibility and remains a separate in-memory demo path. Do not treat it as durable submission.

## Local database

Default: `jdbc:h2:file:./workspace-workflows`, relative to backend process working directory. Override using WORKFLOW_DB_URL, WORKFLOW_DB_USER and WORKFLOW_DB_PASSWORD. Tests use an in-memory database. Never use real customer data. Production needs reviewed migrations, encryption, secrets, backups, retention and an approved database.

## Active-screen resolution

Initial page calls resolveApplicationEntry(scope, screenId), defaulting to A101 only for a new workflow. For resume, the authorized checkpoint selects the current screen. Product presentation, composed view and relevant committed model cross the RSC boundary; the configuration catalogue does not. After a committed backend transition, the Server Action calls resolveApplicationScreen(context, acknowledgement.screenId) locally. The server consumes the resolved composition, section ordering and section labels and selects the destination React slots. No standalone screen, composition plan or configuration snapshot is returned to the browser. The active view carries component and template properties needed by its interactive islands, not the configuration catalogue.

The client strictly validates acknowledgement metadata (workflowId, version, screenId, receiptId). `persist(event)` has no required destination argument: the response `screenId` selects the view; if the event provided a conditional `screenId` the request includes `requestedScreenId` and the acknowledgement must match it. `applyCommittedApplicationTransition` checks the corresponding semantic review state before committing the client checkpoint. Unknown, stale or incompatible destinations are rejected without changing screens or advancing the checkpoint, and uncertain operations retain the exact replay payload. START facts, such as committed payment frequency, are passed inside the view. The separate JSON transition API returns the backend acknowledgement only; it does not resolve a screen. No extra browser or upstream configuration request is introduced. A failed server composition leaves the previous screen visible; matching committed operations can be replayed. Resume now restores the persisted model and version using the authorized read contract; see ADR-031.

Whole-journey aggregation exists only in workspace/tests/configuration-fixture.ts; production resolution is single-screen only.

## Remaining work

- Application-list discovery, incomplete-field draft saving/autosave, expiry/retention and production Cosmos DB integration remain future work. Resume by opaque workflow ID is implemented against the demo database; no browser data storage.
- Replace or retire legacy direct submission; define production transaction boundaries and idempotency history.
- A102 BACK now conditions its destination on editable versus completed receipt-detail state (A101 versus A103). Add further concrete branches and entry-state/eligibility rules only when the authoritative service supports them. The optional proposed `requestedScreenId` is validated before persistence; otherwise the backend chooses as before. Arbitrary direct entry (other than the authorized persisted position), external navigation policy and cross-tab reconciliation remain separate requirements.

## Server composition boundary

The lightweight portal composer registry delegates to the owning screen's server/compose.tsx. Initial page selects the product UI provider and creates the new or resumed active screen React tree on the Next server. The browser does not map a section plan to screen components. The screen action uses a single Server Action POST; it reauthorizes independently, invokes the same workflow service, then composes only the acknowledged destination. The returned React Server Component payload contains the selected screen entry and ordered section islands with their required provider props, plus the checkpoint. The client workflow owns mounted navigation derived from the committed backend model; A101 START initializes the form from that data after BACK/EDIT or resume, preserving mounted panel preferences when available. Product-specific interactive bindings use the selected coverage renderer token and presentation props rather than the composition plan. Template layout, tabs, actions and field interactivity remain client-side. A102 START consumes the backend's committed payment fact; A103 requires the committed receipt. The JSON transition endpoint returns an acknowledgement only; it is not used by the browser journey.

The Server Action is not a second navigation request and does not return JSX through JSON. No browser persistence is introduced. Recovery on refresh uses the authorized checkpoint read; see ADR-031. The RSC transport and latency require actual production build and browser CI evidence.

The old client materialization and idle screen preload helpers are removed. Browser data access retains reads, while navigation writes use the Server Action. Compatibility JSON routes remain explicitly separate. See [ADR-017](decisions/ADR-017.md).

See [ADR-019](decisions/ADR-019.md) for mounted-state retry and the UI-only phase boundary. ADR-030 adds only the optional `requestedScreenId` contract field and a pre-commit eligibility check; the existing demo routes, database and authorization remain unchanged.


## START and resume from the committed model

The existing transition response includes the saved application model along with checkpoint metadata. The browser validates and uses that model to mount the selected screen; BACK restores from this model, not a remembered browser snapshot. The compatibility JSON BFF response remains acknowledgement-only. A fresh URL `/{tenant}/{product}/application` initializes defaults; after the first save attempt the URL carries only `workflowId`. A definite first-write rejection removes it; an ambiguous outcome retains it so the same URL can retrieve the last committed state.

On reopening the URL, `GET /api/v1/{tenant}/{product}/workflow-transitions/{workflowId}` independently authorizes tenant/product/user and reads version, current screen, receipt and saved model without writing. Missing/unauthorized IDs fail closed. Only the returned screen is resolved/composed; START initializes its controls from the prepared model without a second GET. Receipt details are non-editable and completion requires a receipt. See [ADR-031](decisions/ADR-031.md) for the Cosmos DB production mapping and remaining gaps.
