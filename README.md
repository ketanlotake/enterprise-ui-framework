# Enterprise UI framework — V1 development

Reference implementation of a multi-tenant Next.js modular monolith backed by Spring Boot. Four root tenants plus 32 sub-tenants × two demo products, five numbered business screen views across the existing three routes, with numbered screen definitions, typed scoped screen composition, scoped client runtime and HTTP request pipeline. **Local demonstration, not production-ready software.** No real identity provider or persistent database is included.

## Development baseline

The application and framework are being built from scratch as **V1**. This is an unreleased development baseline, not a finalized public contract. Normal commits do not change the project version. See [multi-team branching, commit and release policy](docs/06-engineering-governance.md#development-workflow) and [development commit history](docs/evidence/change-journal.md#commit-history).

## Documentation

Start with the [audience-based documentation hub](docs/README.md). Leadership: [executive proposal](docs/01-executive-proposal.md) and [roadmap](docs/07-roadmap.md). Technical leads: [capabilities](docs/02-framework-capabilities.md), [end-to-end design](docs/03-system-design.md) and [architecture decision process](docs/04-architecture-decisions.md). Developers: [handbook](docs/05-developer-handbook.md) and [engineering governance](docs/06-engineering-governance.md). The [existing decision register](docs/decisions/README.md) and [master TODO list](docs/future-scope.md) remain authoritative.

Start architecture work with the [Phase 0 system design methodology](docs/reference/design-foundations.md#system-design-methodology). Read the [five-year architecture charter](docs/reference/design-foundations.md#architecture-charter) for engineering goals and proposed acceptance targets before designing features. Start with the [V1 documentation hub](docs/README.md) for current architecture, screen specifications, field/component catalogues, decisions, known gaps, development and release workflow. Documentation changes accompany implementation changes; see [maintenance policy](docs/06-engineering-governance.md#documentation-policy).

## Run locally (Mac / Linux)

Prerequisites: Node 22.16+ (22 LTS recommended), pnpm 10, Java 21, Maven 3.9+, internet access for dependency resolution. From the repository root:

```bash
corepack enable                 # or npm install -g pnpm@10
pnpm install                    # creates pnpm-lock.yaml; commit it after review
pnpm compile:config             # regenerate from typed configuration source
cp app/portal/.env.example app/portal/.env.local
```

Terminal 1:

```bash
export BACKEND_DEMO_SECRET=local-backend-secret-change-before-use
mvn -f backend/pom.xml spring-boot:run
```

Terminal 2:

```bash
pnpm dev
```

Visit http://localhost:3000. Select Alice to access all demo scopes/products; Bob has Beta read-only permissions and Carol has Delta 12 read-only permissions. Use localhost consistently (not 127.0.0.1) in the browser. For a custom host or proxy, set `APP_ORIGIN` to its exact origin. The demo session is signed and expires after an hour. Demo secrets are publicly known examples; never expose this server or use real customer data. Backend listens on loopback only.

## Try the sample

| URL | Expected behaviour |
| --- | --- |
| /alpha/life | Alpha branding, dashboard |
| /alpha/life/customers | Alpha Life customers, searchable table |
| /alpha/life/application | Shared contractor/insured/agent/payment, Life design and coverage |
| /alpha/health/application | Health coverage without the Life design section |
| /beta/life/application | Beta theme, employer section required |
| /beta/health/application | Both overrides plus combined title |
| /beta/life/customers as Bob | Read access, no application navigation |
| /alpha/life as Bob | Denied |

Application submissions require insuredPersonName and agentCode in addition to the existing fields. The UI supplies both. Application submission adds a sample customer to the in-memory tenant/product list; reload the list to see it. Restarting the backend clears data. This is not an insurance policy creation workflow.

## Key source files

- `app/portal/app/[tenant]/[product]`: routes, layouts, permission checks, server dashboard.
- `app/portal/src/composition/application-workflow-entry.tsx`: application composition root, lazy product hosts and coverage renderer registrations.
- `framework/configuration/composition.ts`: generic immutable structural resolver and renderer materialization; `framework/screen-engine/ScreenRuntime.tsx`: scoped execution.
- `app/configuration/catalogue/composition.ts`: derives plans from screen-owned metadata and product capabilities. See the numbered `app/screens/<area>/<screen>/configuration.server.ts` files for actual local IDs and sparse overrides; `app/screens/catalogue/catalogue.server.ts` assembles small descriptor and loader references.
- `app/shell`: theme, navigation, tenant context, local React navigation state, next-intl menu translations.
- `framework/design-system`: MUI wrapper components and theme tokens.
- `framework/layout-primitives`: generic form section, loading and error primitives.
- `app/templates`: development-owned registration, confirmation, completion, dashboard and search templates; scoped renderer registry. See [template contract](docs/reference/ui-catalogue.md#screen-templates).
- `app/screens/customer/A105-customer-search/client`: customer search, filtering, refresh and scoped presentation.
- `app/processes/application`: form orchestration, shared payment, validation and navigation; A102 owns submission.
- `app/products/<product>`: one folder per product (definition, shared metadata and helpers); `app/products/registry.ts` lists them.
- `app/tenants/<tenant>`: one folder per tenant (brand and business policy); sub-tenants are entries in `subtenants.ts`; `app/tenants/extensions` holds the tenant extension component.
- `app/configuration`: scope, eligibility, policy and screen configuration resolution.

The full layout and import rules are in [folder structure](docs/reference/screen-configuration.md#folder-structure).
- `app/data-access`: runtime Zod contract validation and typed client/server adapters.
- `backend`: Spring Boot controller, service, authorization, repository and tests.
- `app/contracts/openapi.yaml`: sample API contract.
- `eslint.config.mjs`: Nx scope and layer restrictions; `nx.json`, each `project.json`: targets and cache configuration.

## Commands

```bash
pnpm format                 # format TypeScript, JSX, config and Java source
pnpm format:check           # check formatting without changing files
pnpm lint                   # Nx architecture lint
pnpm typecheck              # strict TypeScript
pnpm test:core              # Node built-in tests, no npm dependencies required
pnpm test                   # Vitest, RTL and MSW tests
pnpm build                  # Next production build
pnpm storybook              # component documentation at localhost:6006
pnpm storybook:build
pnpm exec playwright install chromium
pnpm test:e2e               # backend must be running; starts Next if needed
mvn -f backend/pom.xml test  # backend integration tests
pnpm generate:screen A106 policy-details policy
pnpm exec nx run tools:generate-screen --id=A107 --name=another-screen --area=policy
pnpm generate:api           # requires Java + downloads generator; generates optional client
pnpm exec nx graph          # inspect module relationships
```

`generate:screen` scaffolds an executable component with mandatory START and local identity/metadata; register explicit references, routes, entitlements, specs and tests yourself. The generator is a small Node CLI wrapped as an Nx target, rather than an installed Nx plugin. Generated OpenAPI client code is optional; the running sample uses hand-authored typed adapters and runtime schemas, which are checked by tests. Replace adapters with generated client integration and add API drift checks when connecting to a real backend.

## Source code formatting

Run `pnpm format` before committing; it uses the existing Prettier dependency for TypeScript, JavaScript, JSX/TSX and supported configuration files, and Maven Spotless with Google Java Format (AOSP style) for Java main and test sources. Run `pnpm format:frontend` or `pnpm format:java` for just one side. CI runs `pnpm format:check` without modifying source. The root `prettier.config.mjs` and `.editorconfig` specify four-space source indentation, two-space JSON/YAML indentation, 100-column target, LF line endings and consistent TypeScript punctuation.

Do not manually reformat generated scope metadata, backend properties, OpenAPI clients, Next.js generated declarations or lockfiles; use their owning generators instead. Documentation Markdown is kept outside this source-formatting command. Formatting changes must not introduce business behavior, change screen ownership or reorder side-effecting imports. Keep large formatting-only changes in a dedicated PR.

## Framework choices and limitations

Next.js 16, React 19, Nx 22, MUI 7, Axios 1, React Hook Form, Zod 4, next-intl 4, Storybook 9, Vitest 3 and Spring Boot 3.5 / Java 21. These are baseline version ranges, not claims of the latest secure versions. Review security updates and create a lockfile before using this as a company baseline. Nx tasks use explicit `nx:run-commands` targets and project tags, not inferred Next.js plugin targets. The V1 development baseline uses dynamic product-host imports; actual production bundle splitting and performance must be measured. The first shared UI patterns are implemented; dashboard charts, complex wizards and master-detail templates are candidates for later extensions. Full application copy is English; the menu demonstrates localization. Observability, real identity federation, persistent tenant isolation and visual regression infrastructure are not implemented. See `docs/03-system-design.md` for the production migration checklist and conventions.

## Verification

See [historical verification evidence](VERIFICATION.md) and the exact revision's PR checks. Local setup commands are not evidence of successful builds or tests. No production readiness is claimed.

## Screen runtime and request pipeline

- Shared initial screen: contractor, insured person, agent and payment; resolve only the product information variant.
- Product variant binds UI, validation and action labels together. Beta adds employer information without cloning the screen.
- Scope: immutable screen definitions, per-mounted-screen context/form, per-workspace local UI state and per-request server context.
- Common protected business API pipeline: access adapter, scope/permission validation, bounded JSON parsing, stateless services, request IDs and safe errors. Session endpoints remain separate.
- Real enterprise authentication/authorization is not integrated: the demo adapter must be replaced with the actual external interface. The backend still only stores a demo customer, not a full application.
- See docs/03-system-design.md for the screen runtime architecture and VERIFICATION.md for actual checks.

## Hierarchical tenancy and performance

See [Architecture and benchmark plan](docs/reference/performance.md#hierarchical-performance). Try `/delta-12/life/application` (20m only, inherited required employer) and `/delta-20/health/application` (premium only, required employer). The typed catalogue is deployment-versioned; Next imports it directly and Spring Boot loads generated effective properties. Demo access does not inherit from parents.

Optional virtual threads: start Spring Boot with `ENABLE_VIRTUAL_THREADS=true` and compare against the default platform-thread mode. Run the local read-only workload using `k6 run app/tests/performance/read-load.js` after starting the application. Tune per-process upstream concurrency and timeouts via `.env.example`; do not treat defaults as production capacity.

## Registration and confirmation workflow

Open `/alpha/life/application` for the blue-accented reference layout or `/delta-12/life/application` for the inherited Delta 12 variant. Information Registration and Confirmation are two modes of the same mounted workflow and route. Completion appears only after a successful backend receipt. Registration uses collapsible common sections and an editable product-design card; confirmation uses read-only values and edit actions, with no bottom-right completion preview. The same tenant theme and product label formatter are used in both modes. See [UI workflow architecture](docs/reference/ui-catalogue.md#ui-workflow).

## Workspace and framework separation

See [workspace/framework separation](docs/reference/screen-configuration.md#workspace-framework). A101 registration, A102 confirmation, A103 completion, A104 dashboard and A105 customer search. Existing route URLs are unchanged. The next screen ID is A106. Earlier design notes describe historical paths, not released versions.

## Configuration authoring

Edit screen-specific presentation in app/screens/<screen>/configuration.server.ts and tenant/product policy in app/configuration/configuration. Do not edit generated artifacts. Run pnpm compile:config and commit generated files; pnpm verify:config checks parity. See [typed configuration design](docs/reference/screen-configuration.md#typed-configuration), [screen composition](docs/reference/screen-configuration.md#screen-composition) and [A101 execution with inputs/outputs](docs/reference/a101-execution-walkthrough.md#a101-execution-walkthrough).

## Production rendering performance

Run pnpm build then pnpm start for manual production verification. Stop the portal before pnpm test:perf; the benchmark starts its own production server. Run pnpm analyze:bundle after build. pnpm test:e2e uses production mode by default; pnpm test:e2e:dev is available for debugging. See [first-render performance](docs/reference/performance.md#first-render-performance).

See [responsibility-based folder hierarchy](docs/reference/screen-configuration.md#responsibility-hierarchy) for the current screen, workflow, portal and resolver structure and [ADR-014](docs/decisions/ADR-014.md) for the decision.
