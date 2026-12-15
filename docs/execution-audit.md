# Execution audit — route and architecture simplification

Baseline: PR #22 merged on main (066dc920); all checks passed on its task revision. The changes below are source changes in the ADR-016 task branch, not yet verified on a production deployment.

| Area | Finding and action | Evidence / limits |
| --- | --- | --- |
| Application startup | Protected layout and page fetched equivalent context independently. Page owns TenantProductLayout; root main-brand layout retained. Reuse application policy brand. | Fewer duplicate call sites; no measured latency claim. |
| Configuration resolution | Manager and screen resolver both validated scope; template wrapper duplicated validation. Single resolver scope validation. | Existing all-scope parity and invalid-scope tests remain. Separate authorization/config validation is intentional. |
| Screen creation | Three branches repeated provider and Suspense composition. Shared WorkflowScreen inside journey controller. | Preserve typed screen inputs, START, current navigation, lazy definitions and form state. |
| Context management | Explicit allowlisted toBrowserContext, server-only AuthorizedContext type, narrowed browser HTTP scope. | Projection tests; display identity and UI permissions retained, never trusted by API. |
| Access management | Shared resolveAuthorizedContext; page access once and independent API access each time. | Test missing identity, mismatch, origin, permission and separate calls. No memoization. |
| Folder structure | Removed redundant protected layout; added one shared page composition component used by all three protected pages. | Keep screen-owned files, composition timing adapter and existing ownership boundaries; no speculative file consolidation. |
| Service layer | Existing stateless factory injection and typed Service contracts are already suitable. | Retain; test protected pipeline and adapter behavior. No forced class/function rewrite. |
| Product UI provider | Child workflow owns form state, product UI provider resolves from incoming snapshot. | Keep fresh variant resolution; no evidence requiring longer-lived schema or reuse across changed props. Profile first. |
| Error handling | Normalize invalid upstream JSON/schema to safe ApiError(502); preserve HTTP status for non-OK response and cancel unused body. | Test malformed response and status without private response detail. Preserve write uncertainty. |
| Testing | New projection, shared-access, origin and transport tests; retain existing core, component, backend, E2E and performance stages. | Full CI pending; no test bypass, no new coverage threshold or dependency. |
| Documentation | Current flow, route boundaries, branding, ADR and journal updated. | This audit is source-derived, not a runtime trace. |

## State and trust boundary
Server-only authorized context is produced from the session and backend, then projected to a small browser view. RequestContext adds an independent request ID and frozen permissions in the API executor. Browser scope selects an endpoint; server authorization is independent. Each mounted page owns providers; A101–A103 retain one mounted workflow. No runtime business result cache or browser business-data storage.

## Remaining work
Profile actual stage timings and compare the production benchmark; verify page navigation and error/loading appearance. Full enterprise identity, persistence and idempotency, formal supply-chain tooling, accessibility/visual regression, SLOs and compatibility checks remain documented production or engineering work. Do not force changes to all 11 areas where no material improvement is demonstrated.

Track all follow-up work by stable task ID in the [master backlog](future-scope.md). Do not maintain a parallel checklist here.
