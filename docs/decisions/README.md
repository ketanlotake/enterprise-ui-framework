# Architecture decision register

| Decision | Status |
| --- | --- |
| [ADR-001 — Modular monolith and ownership boundaries](ADR-001.md) | Adopted for V1 development |
| [ADR-002 — Scoped component configuration](ADR-002.md) | Adopted for V1 development |
| [ADR-003 — Workflow and request isolation](ADR-003.md) | Adopted for V1 development |
| [ADR-004 — V1 and multi-team releases](ADR-004.md) | Adopted for V1 development; admin enforcement pending |
| [ADR-005 — Developer-owned scoped screen templates](ADR-005.md) | Adopted for V1 development |
| [ADR-006 — Typed configuration and scoped server snapshots](ADR-006.md) | Adopted for V1 development |
| [ADR-007 — Typed scoped screen composition](ADR-007.md) | Adopted for V1 development; CI and review tracked in PR |
| [ADR-008 — Lightweight platform and five-year architecture charter](ADR-008.md) | Proposed for V1 owner review |
| [ADR-009 — Localize scope configuration](ADR-009.md) | Adopted in PR #7; presentation ownership superseded by ADR-012 |
| [ADR-010 — Component-driven shared workflow and product eligibility](ADR-010.md) | Implemented in current source; see ADR-012 for current metadata ownership |
| [ADR-011 — Mandatory screen START and workflow-owned navigation](ADR-011.md) | Merged in PR #9 |
| [ADR-012 — Screen-owned metadata and sparse overrides](ADR-012.md) | Merged in PR #10; full CI passed |
| [ADR-013 — Response-driven navigation and conditional presentation](ADR-013.md) | Merged in PR #11; full CI passed |
| [ADR-014 — Responsibility-based screen and workflow hierarchy](ADR-014.md) | Merged in PR #20; full CI passed for original revision; client naming refinement documented | 
| [ADR-015 — Stateless execution and immutable configuration](ADR-015.md) | Merged in PR #22; full CI passed |
| [ADR-016 — Authorized page ownership and execution simplification](ADR-016.md) | Implemented on task branch; verification pending |
| [ADR-017 — Hybrid server/client architecture consolidation](ADR-017.md) | Merged in PR #27; full CI passed |
| [ADR-018 — Architecture governance agent and evidence gate](ADR-018.md) | Merged in PR #28; UI-first scope in PR #33 |
| [ADR-019 — UI-only uncertain-operation recovery and product presentation](ADR-019.md) | Merged in PR #29; main CI passed |
| [ADR-021 — UI cleanup and existing abstraction consolidation](ADR-021.md) | Merged in PR #36 |
| [ADR-022 — Typed dynamic UI interactions](ADR-022.md) | Implemented on task branch; verification pending |
| [ADR-023 — UI capability completeness and incremental integration](ADR-023.md) | Implemented in part on PR #37; verification pending |

| [ADR-024 — Dependency-aware screen composition](ADR-024.md) | Implemented on task branch; verification pending |

| [ADR-025 — Screen-owned calculated output summaries](ADR-025.md) | Implemented on task branch; verification pending |
| [ADR-026 — Retain screen-first composition and clarify metadata ownership](ADR-026.md) | Implemented on task branch; CI and owner review pending |
| [ADR-027 — Screen-first ownership, shared scope fragments and response composition](ADR-027.md) | Implemented on task branch; exact-revision CI and owner review required |

| [ADR-028 — Axios transport and typed screen API action mapping](ADR-028.md) | Merged in PR #59; all four implementation workflows passed; detailed technology comparison recorded in ADR |

| [ADR-029 — Immutable screen plans and stateless resolution](ADR-029.md) | Implemented on task branch; exact-revision CI and owner review pending |

| [ADR-030 — Implicit response-driven persisted navigation](ADR-030.md) | Implemented on task branch; exact-revision CI and owner review required |

| [ADR-031 — Persisted model restoration through START](ADR-031.md) | Implemented on task branch; exact-revision CI and owner review required |

| [ADR-032 — Shared screen components and workflow progress](ADR-032.md) | Implemented on task branch; exact-revision CI and owner review required |

| [ADR-033 — Cross-field synchronization in the mounted application model](ADR-033.md) | Implemented on task branch; exact-revision CI and owner review required |

| [ADR-034 — Typed component event bindings](ADR-034.md) | Implemented on task branch; exact-revision CI and owner review required |

| [ADR-035 — Remove unused query provider and consolidate component events](ADR-035.md) | Implemented on cleanup task branch; exact-revision CI and independent owner review required |

| [ADR-036 — Consistent screen component, rule and action ownership](ADR-036.md) | Implemented on task branch; exact-revision CI and owner review required |

| [ADR-037 — Unified screen configuration](ADR-037.md) | Implemented on branch, pending review |
| [ADR-038 — Shared screen renderer and workflow entries](ADR-038.md) | Implemented on branch, pending review |

| [ADR-039 — Component-owned resolved presentation](ADR-039.md) | Implemented on task branch; exact-revision CI and owner review required |
| [ADR-040 — Folder structure for multi-tenant scale](ADR-040.md) | STRUCT-01 to 05 implemented on one task branch; exact-revision CI and owner review required |
| [ADR-041 — File-name scopes, shared section variants and generated loader indexes](ADR-041.md) | Implemented on task branch; partly supersedes ADR-012 |
| [ADR-042 — Application process as data](ADR-042.md) | Implemented on task branch (replace only) |
| [ADR-043 — Menu from screen metadata and one page route](ADR-043.md) | Implemented on task branch; partly supersedes ADR-016 |
| [ADR-044 — Generators and configuration report](ADR-044.md) | Implemented on task branch |
| [ADR-045 — Screen actions choose the next screen](ADR-045.md) | Implemented on task branch; partly supersedes ADR-011 and ADR-042 |
| [ADR-046 — One request context and one rules load per request](ADR-046.md) | Implemented on task branch; refines ADR-015 and ADR-045 |
| [ADR-047 — Business processes: generic runtime and one action vocabulary](ADR-047.md) | Implemented on task branch; renames journey to process; refines ADR-042, ADR-045, ADR-046 |
| [ADR-048 — Process registration: a process-independent manager and business-specific controllers](ADR-048.md) | Implemented on task branch; refines ADR-047, ADR-042, ADR-045 |

ADRs preserve the decision context at the time it was made. Current instructions are in [architecture](../03-system-design.md#architecture). Historical verification is not evidence of current CI. Use the [ADR template](template.md) for new material decisions.

| [ADR-018 — Screen-owned rules and product UI](ADR-018.md) | Proposed in PR #44; CI required |
