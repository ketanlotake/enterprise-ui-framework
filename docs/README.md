# Enterprise UI Framework — documentation

**Current baseline:** unreleased V1 development. Five implemented demo screens, four root tenants, 32 subtenants and two products. Source code, tests and API schemas define actual behavior; insurer approval and production readiness have not been established.

## Start here — choose by audience

| Document | Primary audience | Question answered |
| --- | --- | --- |
| [01 Executive architecture proposal](01-executive-proposal.md) | VP, directors, business and technology leadership | Why change the UI system, what is the target and what needs approval? |
| [02 Framework capabilities](02-framework-capabilities.md) | Product owners, managers, architects | What exists now, what is partial, and where are the gaps? |
| [03 System architecture and detailed design](03-system-design.md) | Solution architects, technical leads | How does a request travel from browser to UI server, backend and response? |
| [04 Architecture and technology decisions](04-architecture-decisions.md) | Enterprise architects, technical reviewers | What alternatives did we compare, and why did we choose the design? |
| [05 Developer handbook](05-developer-handbook.md) | Application developers, new joiners | How do I configure and extend a tenant, product or screen? |
| [06 Engineering governance and quality](06-engineering-governance.md) | Platform team, QA, DevOps, leads | How do we manage quality, performance, change and review? |
| [07 Roadmap and delivery plan](07-roadmap.md) | VP, managers, delivery owners | What is the delivery path, risk and success evidence? |

## Direct access to authoritative records

- [Current decision register — all ADRs](decisions/README.md): preserve adopted, rejected and superseded decisions, technology comparisons, rationale and original status. [ADR template](decisions/template.md).
- [Master TODO list](future-scope.md): the complete existing backlog with priorities, acceptance criteria and task history. The roadmap is a reading guide, not a second backlog.
- [Screen specifications](screens/README.md): A101–A105 and [specification template](screens/template.md). [Life](products/life.md) and [Health](products/health.md).
- [API contract](../workspace/contracts/openapi.yaml): transport schema, not an approved insurer domain model.
- [Local setup and commands](../README.md), [repository development rules](../AGENTS.md).

## Detailed design references

| Reference | Use when you need |
| --- | --- |
| [Design foundations](reference/design-foundations.md) | Proposed five-year charter and evidence-based system design methodology |
| [Screen configuration and composition](reference/screen-configuration.md) | Ownership, hierarchy, typed metadata, scoped rules and immutable composition |
| [UI component and template catalogue](reference/ui-catalogue.md) | Stable IDs, configuration, enterprise layouts, branding and UI design |
| [Workflow and interactive UI contracts](reference/workflow-and-interactions.md) | START, API actions, response rules, committed navigation, model sync and component events |
| [A101 execution walkthrough](reference/a101-execution-walkthrough.md) | File/function calls, inputs, outputs, A101 → A102 and recovery |
| [Performance reference](reference/performance.md) | First render, hierarchical tenancy, budgets and measurement |
| [Architecture governance review guide](reference/architecture-governance.md) | UI-first checklist, review modes and evidence report |

## Historical evidence

- [Change journal and commit history](evidence/change-journal.md).
- [Execution and cleanup audits](evidence/audits.md).
- [Verification report](../VERIFICATION.md) and exact-revision CI.

## VP presentation reading order

Start with **01 → 02 → 03 (end-to-end sequence) → 04 (decision rationale) → 07**. Use 05 and 06 for questions about adoption, developer productivity and engineering controls. Open linked technical references and ADRs for supporting evidence, rather than duplicating the material in slides.

## Maintenance

Current references explain actual behavior; proposed target, historical records and open production requirements are explicitly distinct. Keep one owner for each current topic. New material decisions go in the ADR register, new work in the master TODO list, and dated evidence in the change journal. Review documentation in the same PR as code and run the [documentation policy checks](06-engineering-governance.md#documentation-policy). Do not infer current CI, production capacity or business approval from historical reports.
