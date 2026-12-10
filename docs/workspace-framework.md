# V1 development — framework and workspace ownership

Platform owns framework/core/contracts, framework/configuration, framework/client/screen-engine, framework/client/runtime, framework/server/request-pipeline, framework/server/http-client, framework/design-system and generic primitives in framework/screen-templates. Development owns workspace/apps/portal, workspace/screen-templates, workspace/screens, workspace/domains, workspace/products, workspace/tenants (catalogue and extensions), workspace/services, workspace/contracts and workspace/backend. Generic hierarchy/cache logic, HTTP transport, admission and request execution are framework-owned; actual business policy merge rules, API adapters and access integration remain workspace-owned. The HTTP transport module is runtime-neutral; the workspace server adapter retains the server-only boundary. The framework does not import workspace business data. Nx owner tags enforce the intended direction; example CODEOWNERS entries require real organization team handles and activation.

| ID | Screen | URL |
| --- | --- | --- |
| A101 | Information Registration | /:tenant/:product/application |
| A102 | Confirmation | same route, workflow state |
| A103 | Completion | same route, backend receipt |
| A104 | Dashboard | /:tenant/:product |
| A105 | Customer Search | /:tenant/:product/customers |

IDs are global, stable and independent of tenant/product. A101–A103 have separate source files and definitions while one mounted ApplicationWorkflow owns the form and submission guard. A104 and A105 are numbered route views. Receipt details reuse the confirmation layout. Existing registration design and API contract remain unchanged. Do not generate placeholder screens for the remaining planned catalogue; allocate new IDs beginning A106 when developing them.

Development adds an authorized route, a catalogue entry, and a numbered folder (generator: pnpm generate:screen A106 policy-details). All numbered screens currently share one Nx project to allow internal workflow composition. Existing @company aliases remain compatible. The demo still does not implement production identity or persistence.

Run from repository root:
```sh
cp workspace/apps/portal/.env.example workspace/apps/portal/.env.local
pnpm install
pnpm test:core
mvn -f workspace/backend/pom.xml spring-boot:run
# separate terminal
pnpm dev
```

Business screen templates and policy cards are workspace-owned. The generic framework resolver handles scope inheritance and never imports registered workspace renderers. See [screen templates](screen-templates.md) and [ADR-005](decisions/ADR-005.md).
