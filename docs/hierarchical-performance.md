# V1 development — hierarchical tenancy and performance

## Implemented scope

Four synthetic root tenants (`alpha`, `beta`, `gamma`, `delta`), with 32 children of delta (`delta-01`–`delta-32`), two demo products and the existing shared screen. All four roots are directly operable in this demo. Production tenant IDs, product eligibility, real external authorization, and actual business policy are not supplied. The existing route `/[tenant]/[product]` uses the effective leaf/root ID, e.g. `/delta-12/life/application`. The server validates it against the catalogue; a parent relationship does not imply data access. Alice has access to all demo scopes; Bob only Beta read-only; Carol only Delta 12 read-only. The backend data repository is keyed by exact effective tenant and product, not by parent.

## Configuration

`workspace/tenants/catalogue/src/configuration/index.ts` is the shared deployment-versioned source. TypeScript resolves product defaults and root-to-leaf tenant settings; the compiler exports the same effective coverage/employer and field rules into `workspace/backend/generated/configuration.properties`. Java loads immutable authoritative policies at startup. Allowed options replace earlier options, must be nonempty and within the base product's capabilities; inherited mandatory employer validation cannot be weakened. Themes merge tokens. Titles and labels use most-specific explicit values. D12 Life restricts coverage to 20m, inherits mandatory employer from Delta Life, changes title/theme. D20 Health restricts coverage to premium and requires employer. The UI receives the same option list and schema, while backend checks remain authoritative. The typed structural resolver applies common, product, and each ancestor tenant/tenant+product layer root-to-leaf. Delta 20 Health selects a registered coverage renderer that reuses the shared product field. Functional variants are cached by effective composition and resolved settings. This example does not execute arbitrary configuration code or implement dynamic runtime configuration distribution.

```mermaid
flowchart TD
    R[Authorized workspace route] --> C[Catalogue: root to effective tenant]
    C --> P[Product policy inheritance]
    P --> V[Immutable effective policy cache]
    V --> H[Lazy product host]
    H --> D[Shared screen + reused functional variant]
    D --> F[Independent form and query state]
    F --> A[Shared request pipeline]
    A --> G[Process-local upstream admission]
    G --> B[Spring Boot: exact tenant access and same policy]
```

Effective policy cache is bounded at 128 entries per runtime (72 valid demo scopes); product-host schema/variant cache deduplicates equivalent functional configurations across branches (branding is separate). Browser workspace key includes effective tenant, product, user, permissions, locale, path and deployment configuration version. Configuration cache contains no user/customer data. No distributed cache is needed for this static demo. For production dynamic config, publish an atomic validated version, invalidate descendants and coordinate rollout across replicas; do not change policy while accepting stale client writes without a compatibility strategy.

## Performance changes

| Change | Benefit | Bound/limitation |
| --- | --- | --- |
| Workspace selection links disable speculative prefetch | Avoid dozens of accidental route/access requests | Clicked routes still load normally |
| Effective policy and functional variant reuse | Avoid repeated hierarchy merge/schema allocation | Fixed deployment catalogue; no measured memory reduction |
| Customer-count endpoint | Avoid dashboard serializing full customer list | Demo count in memory, production DB count/index needs profiling |
| Per-process upstream admission | Bound in-flight downstream work and limit noisy neighbors | Default 128 total, 64 per root, 32 per effective tenant; reject 503/429, no waiting queue; tune from load test |
| Upstream timeout | Bound frontend wait | Default 5s per backend call, not proof downstream write was rolled back or stopped |
| Consume/cancel response body before gate release | Bound response processing and preserve connection reuse where possible | Does not cap downstream work continuing after timeout |
| Read and write automatic query retries disabled | Avoid amplifying overload | UI must offer intentional retry; never blindly retry uncertain writes |
| Server-Timing + request ID | Observe API pipeline latency | Does not replace OpenTelemetry or per-stage metrics |
| Optional virtual threads | Compare blocking I/O execution with platform threads | Disabled by default, Java 21+; no guaranteed gain |
| Graceful backend shutdown | Allow bounded drain of active work | Deployment must honor grace period |

The upstream gate includes context lookups and business calls, including direct server-rendered requests. Limits are per Node process, not global quotas. Parent + effective-tenant limits are enforced together; unrelated scopes may still share global capacity. Access remains independently enforced for every protected backend call. No queue and no automatic retries are introduced. Production gateway-level fairness, global limits, idempotency, DB pool sizing and distributed tracing are still required. Do not expose the demo or use real customer data.

## Benchmark plan (not executed)

Start the demo following README. Run `k6 run workspace/tests/performance/read-load.js` locally. Default 20 reads/s for 30s; vary `RPS`, `DURATION`, `VUS`, `MAX_VUS`, `P95_MS`. `HOT_SCOPE=delta-12/life` targets one branch; to test fairness, run a separate mixed-scope test at the same time. Each API request includes a backend access-context lookup and a customer read. The k6 script tests the real BFF route, not a direct mock. It only performs reads after demo login. Use only on a system you control. Example thresholds (P95 500ms, errors/overload <1%, no dropped iterations) are illustrative, not production SLOs. Run the same workload with `ENABLE_VIRTUAL_THREADS=true` set in backend environment and then false; compare successful RPS, P50/P95/P99, rejection/error rate, CPU, RSS, event-loop delay, JVM threads and GC. Record cold and warm cache, ramp to saturation, test mixed tenants and hot-tenant interference. For realistic DB tests, replace demo storage with a representative database and instrument connection acquisition/hold time, locks and query latency. Measure UI bundle size and INP separately. Do not conclude performance is superior without results.

## Remaining

Real identity provider and access policies, persistent application/draft storage, approved real product eligibility per scope, deployment-wide policy version consistency, durable idempotency, production connection pool configuration, OpenTelemetry/metrics, response/payload pagination, load benchmarks and remaining screens are outside this demo. Configuration uses synthetic sample rules, not real insurance business rules. No dependency upgrades are made.

## Typed configuration optimization

The resolver indexes screen-local scope layers, selects only relevant ancestry patches and uses entry-bounded LRU caches. Route-specific server snapshots replace client-side full business catalogue imports. See [typed configuration](typed-configuration.md) for actual capacity, metrics and synthetic tests. Build-time validation still enumerates the known scope matrix. No production performance or memory benchmark is claimed.

## First-render performance

See [production rendering and budgets](first-render-performance.md). Automatic bulk workspace prefetch remains disabled; intent-only prefetch is added. A102/A103 code and unvisited registration tab content are deferred; production browser regression checks are now part of CI.
