# Runtime walkthrough — journey and API execution

This walkthrough describes the historical direct-submit path. For the current persistence-gated UI journey, see [persistence-gated workflow](persistence-gated-workflow.md). Start with [A101 file-by-file inputs and outputs](a101-execution-walkthrough.md) for screen creation; this guide focuses on state transition and protected HTTP execution.

## 1. End-to-end journey

| Stage | Source | Output |
| --- | --- | --- |
| Authorized route | portal app/[tenant]/[product]/application/page.tsx, src/access/context.ts | Verified server context, then allowlisted browser workspace |
| Server configuration | catalogue/src/manager.ts | Immutable scope-specific snapshot |
| Product host | portal/src/composition/application-composition.tsx, products | Executable variant |
| Workflow | workflows/application/client/ApplicationWorkflow.tsx, workflow.ts | Local form, navigation and selected screen |
| A101 START | ScreenRuntime, A101 screen | Ready; prepared draft, no additional initialization read |
| A101 Next | A101/client/actions.ts | Validated REGISTRATION_COMPLETED event or local errors |
| A102 START | Confirmation definition | Payment fact derived from frozen review snapshot |
| A102 Submit | A102/client/actions.ts | Valid receipt or unconfirmed submission outcome |
| A103 START | Completion definition | Ready only with receipt ID |

A101–A103 share a single route. See [screen actions](screen-actions.md), [UI workflow](ui-workflow.md) and [screen catalogue](screens/README.md). A104/A105 receive only their page snapshot. A104 streams server count; A105 START fetches customers once and passes the result to screen-owned state; Refresh performs a new read.

## 2. Protected API example: A102 Submit

Assume valid reviewed Alpha Life data, acknowledgement checked and no active submission. A101 has not written to the backend. Example data below is abbreviated and not a complete valid Life payload.

### Step 1 — Browser data adapter

Source: [A102 actions](../workspace/screens/A102-confirmation/client/actions.ts), [data access](../workspace/services/data-access/src/index.ts).

Input: verified workspace plus reviewed snapshot. Output: HTTP POST /api/alpha/life/applications, Content-Type application/json, body = reviewed ApplicationInput. The browser does not send authoritative permissions as request-body fields.

### Step 2 — Route declaration

Source: `workspace/apps/portal/app/api/[tenant]/[product]/applications/route.ts`.

```ts
{
  permission:'application:create',
  requireOrigin:true,
  status:201,
  parse: /* bounded JSON + applicationSchema.safeParse */,
  execute: /* applicationService.executionDomain(context,input) */
}
```

Output: an endpoint handler produced by defineApi. The customer GET route uses the same executor with customer:read and undefined parsed input.

### Step 3 — Request execution and access

Source: [BFF](../workspace/apps/portal/src/api/bff.ts), [generic request pipeline](../framework/server/request-pipeline/src/index.ts).

Input: HTTP request and route params. Executor creates a unique request ID, checks write origin, resolves trusted access via the demo adapter delegating to resolveAuthorizedContext, validates returned scope and permission, and freezes an independent context. Example:

```ts
{
  tenantId:'alpha', productId:'life',
  userId:'alice', locale:'en',
  permissions:['customer:read','application:create'],
  requestId:generatedUuid
}
```

AsyncLocalStorage is for request correlation only; service receives the context explicitly. No session, unsupported scope, mismatched scope or denied permission stops execution before the service.

### Step 4 — Parse and invoke stateless service

Source: [pipeline](../framework/server/request-pipeline/src/index.ts), [application schema](../workspace/services/data-access/src/contracts/application.ts), [services](../workspace/apps/portal/src/api/services.ts).

Input: request and trusted context. Output of parse: validated ApplicationInput. readJson requires JSON, bounds body to 64 KiB by default and rejects invalid UTF-8/JSON. The injected application service checks current A101 configured field constraints, then passes context and input to its injected server adapter. It never retains request-specific values in shared service state.

### Step 5 — Backend request and response

Source: [server data access](../workspace/services/data-access/src/server.ts), [OpenAPI](../workspace/contracts/openapi.yaml), workspace/backend.

Output request: POST /api/v1/alpha/life/applications with validated body, demo identity headers and request ID; demo secret remains server-side. Transport applies per-process admission and timeout. Spring Boot independently checks access and applicable policy; demo creates a scoped customer in memory. Full insurer validation and durable persistence are not implemented. Example returned value:

```ts
{ id: 'example-receipt-id' }
```

Receipt schema requires nonblank ID.

### Step 6 — HTTP and workflow result

Successful BFF output: HTTP 201 with receipt JSON, Cache-Control private/no-store, X-Request-ID and Server-Timing headers. Browser validates response. A102 emits:

```ts
{
  type:'SUBMISSION_RESULT',
  result:{status:'success',receipt:{id:'example-receipt-id'}},
  snapshot:reviewedSnapshot
}
```

Workflow rejects stale snapshot or invalid receipt. Otherwise state becomes completion with receiptId; A103 checks it in START. A subsequent customer screen entry performs a fresh read. Failure emits unconfirmed; A102 stays visible with warning. No automatic write retry, and transport cancellation/timeout cannot establish whether the server committed a write.

## 3. Error contract

| Condition | Output |
| --- | --- |
| No demo session | 401 |
| Origin, scope mismatch or missing permission | 403 |
| Unsupported scope | 404 |
| Invalid input or configured field check | 400 |
| Body exceeds limit | 413 |
| Unsupported media type | 415 |
| Overload | 429/503 where applicable; Retry-After |
| Upstream timeout | 504 |
| Unexpected upstream failure | Mapped safe error, typically 502 |

Errors have safe generic JSON messages, request ID and timing. User-facing A102 treats failed/uncertain submission as unconfirmed; no claim of rollback. Actual status mapping depends on the access adapter/upstream response. See [hierarchical performance](hierarchical-performance.md) for admission and timeout limits.

## 4. Debugging

Server breakpoints: route parse → createApiExecutor handler → access.resolve → endpoint.execute → ApplicationService.executionDomain → createApplicationServer → backend controller/service. Browser breakpoints: A102 submit action → browser data adapter → workflow dispatch/applicationTransition. Inspect request ID, verified scope, parse result type and receipt status; do not log actual customer data or credentials.

Current gaps: real identity, full insurer schema/quote integration, persistent application and durable idempotency. See [project status](project-status.md).

## 5. Request and presentation boundary
Each protected page resolves access once, projects the browser-safe context and renders WorkspacePage. No protected parent layout issues a second access call. Each API request independently invokes resolveAuthorizedContext, still followed by endpoint permission checks. Browser data adapters need only tenant and product for the URL. The backend remains authoritative. Invalid response JSON or schema produces a safe ApiError(502, 'Invalid response'); an HTTP error preserves its status without revealing its body. See [ADR-016](decisions/ADR-016.md).
