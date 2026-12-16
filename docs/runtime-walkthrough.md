# Runtime walkthrough — current journey and API execution

See [A101 execution trace](a101-execution-walkthrough.md) for file/function input/output details and [persistence-gated workflow](persistence-gated-workflow.md) for the full acknowledgement and retry contract.

| Stage | Owner | Output |
| --- | --- | --- |
| Authorized entry | Portal access/context.ts | Verified server context and allowlisted browser context |
| Active screen | Catalogue manager and screen-owned composer | Only current configuration and prepared view |
| Product binding | Product UI provider | Effective options, validation, defaults and executable extensions |
| START | ScreenRuntime and local definition | Ready data or recoverable error |
| NEXT / BACK / EDIT / SUBMIT | Local actions and ApplicationWorkflow | Typed event, existing server action request, committed acknowledgement |
| Response | advanceApplication | Only destination screen resolved and composed |
| Navigation | ApplicationWorkflow | Verified view + immutable draft/review or receipt |

A101–A103 share one route; no direct browser submission adapter. Each transition uses a single browser Server Action POST. Server-side authorization and the existing backend transition remain separate necessary operations. A102 submission uses useScreenActions, not a duplicate mutation controller. The persistence lock and exact pending retry remain independent safety checks. A104 optional count streams independently and returns an unavailable status on failure; A105 START and refresh use the same typed Axios endpoint and authorized customer read. Refresh captures scope, maps validated customer DTOs into screen-owned rows, and applies them to mounted state through the existing action controller.

## Existing BFF routes

Customer GET uses defineApi from portal/src/api/bff.ts and createApiExecutor from framework/server/request-pipeline. HTTP transport is Axios in the centralized browser and upstream clients; Next Server Actions remain the framework-native transition mechanism. Each request receives its own correlation ID, resolves authorized access, validates scope and permission, parses bounded inputs where applicable, invokes the stateless service and validates the upstream response. No shared request state or browser credentials treated as authorization. The direct applications POST and JSON workflow-transitions route are compatibility endpoints; neither drives the normal screen journey. Existing contracts remain unchanged. Direct and workflow services share configured registration field checks.

## Failure and recovery

Invalid input or existing 400 rejection leaves the form available for correction. Timeout, malformed acknowledgement, lost response and uncertain commit retain the exact mounted request for explicit retry. Affected workflow view becomes inert while unresolved, but the shell remains usable. No automatic write retry or optimistic success. Reload recovery is deferred. Customer reads can retry, and stale reads are cancelled. Mandatory access/START failures remain safe blockers.

## Debugging

Trace portal route → authorized context → active configuration → composer → ScreenRuntime START. For writes trace local action → ApplicationWorkflow.persist → advanceApplication → workflowService → existing transport → verified acknowledgement → committed view. For BFF reads trace defineEndpoint → BrowserApiClient (Axios) → defineApi → request executor → authorization → service → upstream Axios → response schema → apiAction mapResponse/apply (refresh). Inspect request IDs and status, not secrets or customer payloads.
