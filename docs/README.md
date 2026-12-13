# V1 documentation hub

This is the entry point for the living documentation of the enterprise UI framework. V1 is under development; requirements, examples and contracts are not production-approved unless explicitly marked. Git is the source of change history. Update affected documentation in the same PR as the implementation.

| Area | Reference |
| --- | --- |
| Setup and local execution | [Repository README](../README.md) |
| Current status and open work | [Project status](project-status.md) |
| **Phase 0 — System design methodology** | [Business and data-first decision sequence](system-design-methodology.md) |
| **Architecture goals and five-year charter** | [Start here: architecture charter](architecture-charter.md) |
| Architecture and technical design | [Architecture handbook](architecture.md) |
| Ownership and directory boundaries | [Workspace/framework separation](workspace-framework.md) |
| Runtime and request execution | [Runtime walkthrough](runtime-walkthrough.md) |
| A101 developer onboarding and debugging | [File-by-file execution with inputs and outputs](a101-execution-walkthrough.md) |
| First-render performance | [Production rendering and budgets](first-render-performance.md) |
| Tenant hierarchy and performance | [Hierarchical tenancy](hierarchical-performance.md) |
| Configuration engine | [Component configuration](component-configuration.md) |
| Stable component IDs and supported properties | [Component catalogue](component-catalogue.md) |
| Screen-owned configuration | [Screen metadata and scoped overrides](screen-owned-configuration.md) |
| Typed configuration and performance design | [Typed configuration](typed-configuration.md) |
| Component-driven shared workflow and exceptional composition | [Screen composition](screen-composition.md) |
| Scoped business screen templates | [Screen template contract](screen-templates.md) |
| Mandatory START, screen actions and workflow navigation | [Action contract and developer guide](screen-actions.md) |
| Conditional navigation and reactive presentation | [Conditional screen flow](conditional-screen-flow.md) |
| UI principles and workflow | [UI workflow](ui-workflow.md) |
| A101–A105 screen specifications | [Screen catalogue](screens/README.md) |
| Life product fields and rules | [Life design specification](products/life.md) |
| API contract | [OpenAPI source](../workspace/contracts/openapi.yaml) |
| Typed configuration sources and backend export | [Source manifest](../workspace/tenants/catalogue/src/configuration/index.ts), [generated Java properties](../workspace/backend/generated/configuration.properties) |
| Cleanup and remaining standards | [Repository cleanup audit](cleanup-audit.md) |
| Future scope — engineering standards | [Deferred Phase 2 backlog](future-scope.md) |
| Routine developer changes | [Change guide and baseline](developer-change-guide.md) |
| Development, review and release | [Development workflow](development-workflow.md), [repository rules](../AGENTS.md) |
| Architectural decisions | [ADR register](decisions/README.md) |
| Development milestones | [Commit history](commit-history.md), [change journal](change-journal.md) |
| Test evidence | [Verification report](../VERIFICATION.md) |
| Documentation maintenance | [Documentation policy](documentation-policy.md) |

The architecture charter sets the proposed engineering direction and acceptance criteria; current-state pages and code establish actual implementation. Current-state pages take precedence over older design notes when they conflict. Historical evidence must retain its original scope. Code, schemas and configuration are authoritative for actual behavior, not illustrative mockups.
