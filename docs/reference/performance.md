# UI performance and hierarchical tenancy reference

**Audience:** performance engineers, platform and QA. Measurement plans, limits and existing engineering guidance. Budget targets are not production-certified results.

## Detailed chapters

- [First-render performance — V1](#first-render-performance)
- [V1 development — hierarchical tenancy and performance](#hierarchical-performance)

<a name="first-render-performance"></a>

## First-render performance — V1

<a name="first-render-performance--diagnosing-latency"></a>

### Diagnosing latency

Development mode compiles routes on demand; measure production output instead. Run the backend, then pnpm build and pnpm start. For a controlled benchmark stop the portal before running pnpm test:perf (it starts its own production server on port 3000). Run pnpm analyze:bundle after build for emitted chunk sizes. pnpm test:e2e now uses the production build by default; pnpm test:e2e:dev remains available for local debugging.

<a name="first-render-performance--runtime-design"></a>

### Runtime design

- Authentication and exact scope authorization remain request-bound; each protected page resolves access once and owns its scoped providers. Protected APIs authorize independently without React cache. Application branding uses the resolved policy snapshot. No skipped permission checks or speculative customer reads. Compare stage timings and browser benchmarks before claiming a latency improvement.
- Dashboard shell and scope metadata render after authorization; the independent customer count is streamed inside Suspense with a loading fallback, still separately authorized by the backend.
- Next.js product UI providers retain separate Life/Health chunks. After authorization, the selected provider import overlaps active configuration resolution. Matching rule imports also overlap the synchronous effective-policy step where scheduling permits. No unrelated scope or screen is preloaded. The server composes only the active screen. Native React/Next loading replaces the legacy client preload wrapper.
- Workspace chooser links disable automatic bulk prefetch and request route prefetch only on pointer hover or keyboard focus, throttled per link for 30 seconds. No blanket prefetch of the tenant/product matrix.
- Registration tabbed layouts initially mount only the active tab body, keep visited bodies mounted, and reveal all on invalid review. React Hook Form defaults and Zod validation remain A101-owned; ordinary accordion input mounting is unchanged for safety.
- Life design condition rendering subscribes only to course, currency, premium method and receipt currency instead of all fields. UI appearance unchanged.
- Framework owns screen lifecycle and request timing. Workspace owns screen composers and tab mounting. Static TypeScript snapshots are resolved before rendering. Rule modules prepare immutable indexes once; repeated requests share source references and product base plans. See [ADR-029](../decisions/ADR-029.md) for the isolated warm resolver benchmark (not an HTTP or browser measurement).

<a name="first-render-performance--measurements-and-budgets"></a>

### Measurements and budgets

Set PERF_LOG=true in the portal environment for server render stage timings (session, backend-context, configuration-workflow/page, backend-customer-count). Only fixed labels and elapsed milliseconds are logged; no user, tenant, request body or customer data. API Server-Timing includes app total, access, parse and service durations on success/failure. Header durations can overlap conceptually with total time. SSR stage logs are not HTTP headers.

Production Playwright benchmark runs serially at tablet viewport on Alpha Life, Delta-12 Life and Beta Health, with a fresh browser context per scope and a repeated navigation. It measures navigation TTFB, first contentful paint when available, elapsed navigation-to-real-interaction (expands accordion or switches tabs), JavaScript resource count, transferred bytes and decoded bytes. This is a first-browser-load proxy, not a process/server cold-start benchmark; the server stays running between cases. No simulated network throttling, no production traffic, no INP/LCP claims. Browser cache/resource timing can report zero byte values for cached resources. Bundle analysis reports all emitted chunks and gzip estimates, not a per-route sum.

CI initially uses conservative smoke budgets (PERF_FORM_READY_MS=5000, PERF_TTFB_MS=2000, PERF_JS_DECODED_BYTES=5000000); override for controlled environments. These are regression guardrails, not business SLOs. Target local warm TTFB <300 ms, interactive <2s and subsequent screen transitions <300 ms after baseline measurement; collect real-user p75 LCP/INP and production cold starts before setting tighter limits. CI uploads the benchmark report; record comparative measurements before claiming gains. Separate API load test remains in hierarchical-performance.md.

<a name="first-render-performance--safety-and-limitations"></a>

### Safety and limitations

Do not eagerly preload every tenant, persist customer data globally, defer mandatory validation, or share mutable form state. Hidden normal accordion inputs remain mounted; full template registry is unchanged pending chunk evidence. Actual deployed device/network latency is not measured by this implementation. On chunk failure, route error UI is used; never automatically retry a submission. No new dependency, version bump or configuration format.

The committed transition benchmark drives NEXT, BACK, NEXT after edit and SUBMIT in a production-build Health journey. It records browser click-to-destination-ready time, decoded RSC response bytes and browser Server Action POST count, requiring one POST per transition. Conservative smoke limits PERF_TRANSITION_READY_MS=5000 and PERF_TRANSITION_RSC_BYTES=1000000 are regression guards only. These are not upstream API counts, wire bytes, p95 latency, or production capacity results. Measure against comparable pre-change builds before claiming improvement.

---

<a name="hierarchical-performance"></a>

## V1 development — hierarchical tenancy and performance

<a name="hierarchical-performance--implemented-scope"></a>

### Implemented scope

Four synthetic root tenants (`alpha`, `beta`, `gamma`, `delta`), with 32 children of delta (`delta-01`–`delta-32`), two demo products and the existing shared screen. All four roots are directly operable in this demo. Production tenant IDs, product eligibility, real external authorization, and actual business policy are not supplied. The existing route `/[tenant]/[product]` uses the effective leaf/root ID, e.g. `/delta-12/life/application`. The server validates it against the catalogue; a parent relationship does not imply data access. Alice has access to all demo scopes; Bob only Beta read-only; Carol only Delta 12 read-only. The backend data repository is keyed by exact effective tenant and product, not by parent.

<a name="hierarchical-performance--configuration"></a>

### Configuration

`workspace/tenants/catalogue/src/configuration/index.ts` is the shared deployment-versioned source. TypeScript resolves product defaults and root-to-leaf tenant settings; the compiler exports the same effective coverage/employer and field rules into `workspace/backend/generated/configuration.properties`. Java loads immutable authoritative policies at startup. Allowed options replace earlier options, must be nonempty and within the base product's capabilities; inherited mandatory employer validation cannot be weakened. Themes merge tokens. Titles and labels use most-specific explicit values. D12 Life restricts coverage to 20m, inherits mandatory employer from Delta Life, changes title/theme. D20 Health restricts coverage to premium and requires employer. The UI receives the same option list and schema, while backend checks remain authoritative. The typed structural resolver applies common, product, and each ancestor tenant/tenant+product layer root-to-leaf. Delta 20 Health selects a registered coverage renderer that reuses the shared product field. Functional variants are constructed for the current journey. This example does not execute arbitrary configuration code or implement dynamic runtime configuration distribution.

```mermaid
flowchart TD
    R[Authorized workspace route] --> C[Catalogue: root to effective tenant]
    C --> P[Product policy inheritance]
    P --> V[Fresh effective policy]
    V --> H[Lazy product host]
    H --> D[Shared screen + journey-local functional variant]
    D --> F[Independent form and screen state]
    F --> A[Shared request pipeline]
    A --> G[Process-local upstream admission]
    G --> B[Spring Boot: exact tenant access and same policy]
```

Every resolution uses immutable source indexes and returns fresh scoped results. Browser workspace identity includes tenant, product, user, permissions, locale, ancestry and configuration version. No runtime business cache or distributed cache is used. Future dynamic configuration requires an atomic validated version and compatible rollout.

<a name="hierarchical-performance--performance-changes"></a>

### Performance changes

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

<a name="hierarchical-performance--benchmark-plan-not-executed"></a>

### Benchmark plan (not executed)

Start the demo following README. Run `k6 run workspace/tests/performance/read-load.js` locally. Default 20 reads/s for 30s; vary `RPS`, `DURATION`, `VUS`, `MAX_VUS`, `P95_MS`. `HOT_SCOPE=delta-12/life` targets one branch; to test fairness, run a separate mixed-scope test at the same time. Each API request includes a backend access-context lookup and a customer read. The k6 script tests the real BFF route, not a direct mock. It only performs reads after demo login. Use only on a system you control. Example thresholds (P95 500ms, errors/overload <1%, no dropped iterations) are illustrative, not production SLOs. Run the same workload with `ENABLE_VIRTUAL_THREADS=true` set in backend environment and then false; compare successful RPS, P50/P95/P99, rejection/error rate, CPU, RSS, event-loop delay, JVM threads and GC. Record cold and repeated browser loads, ramp to saturation, test mixed tenants and hot-tenant interference. For realistic DB tests, replace demo storage with a representative database and instrument connection acquisition/hold time, locks and query latency. Measure UI bundle size and INP separately. Do not conclude performance is superior without results.

<a name="hierarchical-performance--remaining"></a>

### Remaining

Real identity provider and access policies, persistent application/draft storage, approved real product eligibility per scope, deployment-wide policy version consistency, durable idempotency, production connection pool configuration, OpenTelemetry/metrics, response/payload pagination, load benchmarks and remaining screens are outside this demo. Configuration uses synthetic sample rules, not real insurance business rules. No dependency upgrades are made.

<a name="hierarchical-performance--typed-configuration-optimization"></a>

### Typed configuration optimization

Each lazy rule module indexes and freezes its authored fragments once. The resolver selects relevant references, merges only required output, and shares the unmodified product-only base composition without retaining resolved tenant/user results. Route-specific server snapshots replace client-side full business catalogue imports. See [typed configuration](screen-configuration.md#typed-configuration) for resolution and synthetic tests. Build-time validation still enumerates the known scope matrix. No production performance or memory benchmark is claimed.

<a name="hierarchical-performance--first-render-performance"></a>

### First-render performance

See [production rendering and budgets](#first-render-performance). Automatic bulk workspace prefetch remains disabled; intent-only prefetch is added. A102/A103 code and unvisited registration tab content are deferred; production browser regression checks are now part of CI.
