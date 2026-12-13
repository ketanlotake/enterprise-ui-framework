# Architecture principles and coding standards

The framework is a configuration-driven modular enterprise UI with stateless request-scoped server execution. See [ADR-015](decisions/ADR-015.md) and [architecture charter](architecture-charter.md).

| Principle | Mandatory practice |
| --- | --- |
| KISS / YAGNI | Use existing mechanisms; no speculative wrappers, empty files, DI containers or mandatory classes. |
| Statelessness | No shared mutable request/business data; no runtime resolved configuration, variant or completed response caches. |
| Functional first | Pure deterministic policy, configuration, validation, composition and workflow functions. |
| Explicit context | Authenticate and authorize independently; pass trusted context and typed input explicitly. Never trust browser permissions. |
| Immutability | Shared static source definitions and finite read-only indexes; new resolved snapshots per execution. |
| Dependency inversion | Inject external adapters through native factories or constructors at module assembly; no service locator. |
| Separation | Workspace depends on framework, never reverse; server-only definitions never enter client bundle. |
| Composition | Reuse components, sparse typed overrides and templates; no full scope matrix or deep inheritance. |
| Workflow | Mandatory START; actions emit outcomes; workflow chooses next screen. |
| Lifecycle | Server request, backend request and browser journey have distinct lifetimes. Cancel obsolete reads, release request resources, no automatic non-idempotent write retry. |
| Security | Verify scope and permissions, validate input and output, no-store protected requests, no sensitive logging. |
| Branding | Shared tokens, main-company chrome, tenant controls; no arbitrary brand colors. |
| Readability | Clear inputs, execution and outputs; group related helpers; document non-obvious decisions. |
| Evidence | Strict types, lint/format, parity, concurrent isolation, E2E and measured performance; record material decisions in ADRs. |

## Fit and limits
SOLID dependency inversion and focused responsibilities, functional core/imperative shell, ports/adapters at I/O boundaries and Twelve-Factor stateless processes fit this design. Do not force full Clean Architecture folder hierarchies onto simple UI components. Synchronous merging still consumes event-loop CPU. No cache is a requirement, not a claim of improved latency. Keep independent access checks and measure duplicate reads before redesigning route ownership.
