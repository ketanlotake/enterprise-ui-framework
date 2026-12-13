# Persistence-gated application workflow

Status: development implementation; CI and review required. H2 file storage is for synthetic demo data, not an approved production database.

## Rule

No business-screen transition inside A101–A103 is applied in the client until the server acknowledges the committed workflow ID, version and destination. Client-only layout tabs are not screen transitions. Leaving the application via unrelated shell navigation is not guarded by this change.

## Input → execution → output

| Stage | Source | Responsibility |
| --- | --- | --- |
| Screen action | A101/client/actions.ts or A102/client/actions.ts | Validate form, or request BACK/SUBMIT |
| Runtime | workflows/application/client/ApplicationWorkflow.tsx | Send workflow ID, current version and action; block duplicate in-flight operations |
| BFF | app/api/[tenant]/[product]/workflow-transitions/route.ts | Same-origin, permission, bounded schema validation |
| Adapter | services/data-access/src/server.ts | Authenticated upstream request |
| Backend | WorkflowController.java, WorkflowService.java | Independently authorize, validate data and allowed transition, lock checkpoint and commit |
| Response | workflow acknowledgement | ID + new version + destination; receipt for submitted applications |
| Client | ApplicationWorkflow.tsx | Validate acknowledgement, dispatch typed event, mount destination and execute START |

A101 NEXT stores the full validated draft and confirmation position together. A102 BACK/EDIT stores the return position before restoring the draft. SUBMIT finalizes the stored draft, not client-supplied replacement data. Completion and read-only details transitions persist their position. Failed responses leave the screen mounted. A replay of the immediately previous operation with the same version/action (and same NEXT data) returns the existing acknowledgement; stale or invalid transitions return 409. The database is scoped to tenant, product, user and workflow ID.

Completed workflow records appear in the customer list/count. The legacy direct application endpoint still exists for API compatibility and remains a separate in-memory demo path. Do not treat it as durable submission.

## Local database

Default: `jdbc:h2:file:./workspace-workflows`, relative to backend process working directory. Override using WORKFLOW_DB_URL, WORKFLOW_DB_USER and WORKFLOW_DB_PASSWORD. Tests use an in-memory database. Never use real customer data. Production needs reviewed migrations, encryption, secrets, backups, retention and an approved database.

## Remaining work

- Resume a committed workflow by ID after reload or browser close; checkpoint exists in storage but the UI does not yet expose retrieval/resume.
- Return only the active screen configuration with the acknowledgement. Current product variant still relies on the journey snapshot; keep it unchanged until the resolver/variant contract is refactored and measured.
- Replace or retire legacy direct submission; define production transaction boundaries and idempotency history.
- Add branch-dependent server destinations, business workflow authorization, external navigation policy and cross-tab recovery. Current workflow is the fixed registration/confirmation/completion demo.
