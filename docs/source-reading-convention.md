# Source reading convention

## Read a file in three questions

Each hand-authored TypeScript, JavaScript and Java source file starts with a concise **Input / Flow / Output** annotation (after a client directive or shebang where applicable). These comments describe the file's responsibility, not a new executable contract. Follow typed parameters, return values and exports for the authoritative details.

- **Input:** values, dependencies, context, callbacks or metadata consumed by the module.
- **Flow:** the actual operations in their existing order; declaration-only files describe assembly or registration rather than a runtime lifecycle.
- **Output:** returned values, rendered UI, events, state updates, HTTP results or exported contracts. Failure paths remain part of the contract.

For larger modules, stage comments separate related code. Do not infer that a React event callback runs during render, or that the declaration order of a module is the same as its runtime call order. Keep hook order and side-effect timing unchanged.

## Follow the main application path

| File | Input → execution → output |
| --- | --- |
| [Application route](../workspace/apps/portal/app/%5Btenant%5D/%5Bproduct%5D/application/page.tsx) | Next route parameters → permission and configuration resolution → product composition |
| [Context](../workspace/apps/portal/src/context.ts) | Tenant/product and signed session → backend scope/permission verification → authorized context |
| [Configuration manager](../workspace/tenants/catalogue/src/manager.ts) | Scope → resolve and cache requested screen metadata → configuration snapshot |
| [Product composition](../workspace/apps/portal/src/application-composition.tsx) | Scope and snapshot → select lazy host → product host |
| [Product host](../workspace/apps/portal/src/variants/shared.tsx) | Product registration and snapshot → resolve variant → application workflow |
| [Application workflow](../workspace/screens/application-workflow/src/index.tsx) | Context, variant and templates → form/state initialization and screen selection → screen runtime |
| [Screen runtime](../framework/client/screen-engine/src/ScreenRuntime.tsx) | Definition, context and input → START (unless explicit no-op), cancellation and presentation → screen UI |
| [A101](../workspace/screens/A101-information-registration/screen.tsx) | Prepared form → render sections; validate on Next → registration outcome |
| [Workflow transitions](../workspace/screens/application-workflow/src/workflow.ts) | Current state and outcome → guarded transition → next state |
| [A102](../workspace/screens/A102-confirmation/screen.tsx) | Review snapshot → review and explicit submission → receipt/unconfirmed outcome |
| [A103](../workspace/screens/A103-completion/screen.tsx) | Receipt and snapshot → START receipt guard → completion/details action |
| [API executor](../framework/server/request-pipeline/src/index.ts) | Request and endpoint contract → authorize, parse, execute → HTTP response |

See the [full A101 walkthrough](a101-execution-walkthrough.md) for call-level details and example values.

## Boundaries of readability-only changes

Preserve executable statements, import order, hook order, authorization, validation, configuration precedence, cache behavior, request isolation, screen IDs, API contracts, business rules and rendered output. Do not move code just to match a comment order. Generated source and generated properties remain generator-owned. JSON, YAML, XML and other non-code configuration files keep their existing schema and format. Existing tests, stories and tooling have annotations describing their own inputs and outputs rather than business execution. Run repository CI before merge; exact source recovery after removing comments is a useful static check, not a substitute for build and regression checks.
