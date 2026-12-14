# Enterprise UI Framework — documentation

**Current baseline:** unreleased V1 development. Five implemented demo screens, four root tenants, 32 subtenants, two products. The source code and API schemas define actual behavior; demo business rules are not insurer-approved. Production readiness has not been established.

## Start here

| I want to… | Read |
| --- | --- |
| Run the application | [Local setup](../README.md) |
| Understand the architecture and why modules exist | [Architecture](architecture.md), [ownership and boundaries](workspace-framework.md) |
| Trace a screen from URL to browser | [Runtime overview](runtime-walkthrough.md), [A101 inputs and outputs](a101-execution-walkthrough.md) |
| Modify or add a screen, tenant or product | [Developer change guide](developer-change-guide.md) |
| Understand business requirements or prepare a screen specification | [Screen catalogue](screens/README.md), [Life](products/life.md) / [Health](products/health.md) specifications, [specification template](screens/template.md) |
| Check what is implemented versus planned | [Project status](project-status.md), [future scope](future-scope.md) |

## 1. Architecture and design decisions

| Document | Scope |
| --- | --- |
| [Architecture](architecture.md) | Current modules, dependency direction, execution, trust and resource boundaries |
| [Execution audit](execution-audit.md) | Eleven-area review, concrete changes, retained design and remaining evidence |
| [Responsibility hierarchy](responsibility-hierarchy.md) | AS-IS/TO-BE, ownership and implementation paths |
| [Coding standards](coding-standards.md) | Industry principles, selected patterns, project-specific decisions and review checklist |
| [Architecture governance agent](architecture-governance.md) | Review modes, 16-category checklist, customization and evidence reports |
| [Architecture charter](architecture-charter.md) | Proposed five-year goals and acceptance targets |
| [System design methodology](system-design-methodology.md) | Business/data-first design phases and deliverables |
| [Decision register](decisions/README.md) | Historical ADRs, status and supersession |

## 2. Development and runtime

| Document | Scope |
| --- | --- |
| [Workspace/framework separation](workspace-framework.md) | Ownership and public boundaries |
| [Developer change guide](developer-change-guide.md) | Concrete edit recipes and verification |
| [Persistence-gated workflow](persistence-gated-workflow.md) | Committed screen transitions, contract, limits and follow-up |
| [Runtime walkthrough](runtime-walkthrough.md) | Application journey and HTTP execution |
| [A101 detailed trace](a101-execution-walkthrough.md) | [Function-call summary](a101-execution-walkthrough.md#0-function-call-summary), source-derived inputs/outputs and breakpoints |
| [Screen actions](screen-actions.md) | Mandatory START, local actions, loading, navigation |
| [Conditional flow](conditional-screen-flow.md) | Prior-screen input and live response-driven rules |
| [API contract](../workspace/contracts/openapi.yaml) | Transport schema; not an approved insurer model |

## 3. Configuration and UI reference

| Document | Scope |
| --- | --- |
| [Typed configuration](typed-configuration.md) | Source, resolver, snapshot, compiler and immutable indexes |
| [Screen-owned metadata](screen-owned-configuration.md) | Where to author sparse presentation overrides |
| [Screen composition](screen-composition.md) | Common panels, product capabilities and actual React renderers |
| [Component configuration](component-configuration.md) | Property behavior and restrictions |
| [Component catalogue](component-catalogue.md) | Supported stable component IDs and adapters |
| [Screen templates](screen-templates.md) | Supported layouts and template contract |
| [Common enterprise screen catalogue and UI guide](basic-screen-templates.md) | All 22 template IDs, shared controls, inputs/outputs, code recipes and Storybook |
| [Branding and theme](branding.md) | Main-brand chrome, tenant inheritance, shared component tokens |
| [UI workflow](ui-workflow.md) | Current registration, review and completion UX |
| [Source manifest](../workspace/tenants/catalogue/src/configuration/index.ts), [Java properties](../workspace/backend/generated/configuration.properties) | Authored catalogue and generated backend export |

## 4. Business specifications

| Screen | Purpose |
| --- | --- |
| [A101](screens/A101.md) | Information registration |
| [A102](screens/A102.md) | Confirmation and read-only submitted details |
| [A103](screens/A103.md) | Completion with receipt |
| [A104](screens/A104.md) | Dashboard |
| [A105](screens/A105.md) | Customer search |

[Screen catalogue and specification template](screens/README.md) · [Life fields and rules](products/life.md) · [Health coverage and scope](products/health.md)

## 5. Quality, operations and delivery

| Document | Scope |
| --- | --- |
| [Hierarchical tenancy and load testing](hierarchical-performance.md) | Policy, isolation, concurrency and backend workload |
| [First-render performance](first-render-performance.md) | Production browser measurement and budgets |
| [Development workflow](development-workflow.md) | Branching, PR, review and release |
| [Documentation policy](documentation-policy.md), [repository rules](../AGENTS.md) | Maintenance and contribution standards |
| [Project status](project-status.md) | Current capability and open decisions |
| [Master task backlog](future-scope.md) | Prioritized architecture, engineering, production and readiness tasks with acceptance criteria |
| [Cleanup audit](cleanup-audit.md), [change journal](change-journal.md), [commit history](commit-history.md), [verification report](../VERIFICATION.md) | Historical changes and evidence |

## Reading and maintenance rules

Current reference pages explain what exists now. Design proposals, ADRs and historical verification remain separate and may describe earlier implementations. Do not follow historical paths as current instructions. For implementation disputes use the actual source, tests and contracts; update the owning reference in the same PR. For production claims require evidence against the exact revision.

- [Dynamic UI interactions](dynamic-ui-interactions.md): typed action results, dynamic constraints, dependent response handling and scoped local navigation.
