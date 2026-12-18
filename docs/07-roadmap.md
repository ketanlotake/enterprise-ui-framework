# 07 — Roadmap and delivery plan

**Audience:** VP, engineering managers, product owners and delivery leads.  
**Owner:** architecture and delivery owners.  
**Status:** UI-first sequencing proposal, not a committed timeline or budget.

## Single authoritative TODO list

Read the [existing master engineering and architecture backlog](future-scope.md) for every task, priority, acceptance criterion, status, original follow-up and dependency. This roadmap provides executive sequencing only; do not copy tasks here or drop open work when updating the roadmap.

## Delivery sequence

| Phase | Outcome | Entry / exit evidence |
| --- | --- | --- |
| 1. Foundation and baseline | Stable UI architecture, source ownership, current capability status | Current main design, exact-revision CI and verified demo execution; see [governance](06-engineering-governance.md) |
| 2. Complete and integrate UI capabilities | Screen composition, model/events, action mapping and persisted workflow behave consistently | Representative screens and scoped errors/resume tested; gaps in master backlog retained |
| 3. Scale and developer experience | Validate that add-screen, product and tenant effort is low and behavior is maintainable | Comparable change-fan-out/onboarding evidence, representative workload and production-build measurement |
| 4. Supporting contract readiness | Integrate approved authoritative identity, business models and backend APIs as needed for UI | Approved business contracts, durable/uncertain-write semantics and UI failure acceptance; backend redesign is deferred unless owner directs it |
| 5. Production readiness and rollout | Verified user experience, operations, security and delivery controls | Approved rollout plan, measured SLOs, accessibility, monitoring, independent review and required business/security acceptance |

Phases can overlap where dependencies allow. Nothing here changes or marks a task complete in the master backlog. The [framework capabilities](02-framework-capabilities.md) is the current implementation status.

## Risks and decision gates

| Risk | Mitigation / owner evidence |
| --- | --- |
| Unmeasured savings or performance claim | Establish current baseline and measure identical scenarios; see [performance reference](reference/performance.md) |
| Complex variations or business exceptions | Demonstrate representative products/tenants; preserve explicit ownership and acceptance tests |
| Incomplete backend-dependent behavior | Test UI/BFF outcomes under delay, rejection, missing facts and uncertain writes; preserve authorization and committed navigation |
| Production domain or identity not approved | Separate demo from approved contract and security review; track blocking dependencies in the backlog |
| Documentation diverges from source | Update impacted owning document, decisions and evidence in same PR; review and verify links |

Present progress using completed capability evidence and open gates, not guessed dates. Assign estimates, accountable owners, milestones and budget after business scope and acceptance criteria are confirmed. For proposed benefits and leadership asks, see [executive proposal](01-executive-proposal.md).
