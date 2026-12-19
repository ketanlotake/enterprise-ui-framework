# First-render performance — V1

## Diagnosing latency

Development mode compiles routes on demand; measure production output instead. Run the backend, then pnpm build and pnpm start. For a controlled benchmark stop the portal before running pnpm test:perf (it starts its own production server on port 3000). Run pnpm analyze:bundle after build for emitted chunk sizes. pnpm test:e2e now uses the production build by default; pnpm test:e2e:dev remains available for local debugging.

## Runtime design

- Authentication and exact scope authorization remain request-bound; each protected page resolves access once and owns its scoped providers. Protected APIs authorize independently without React cache. Application branding uses the resolved policy snapshot. No skipped permission checks or speculative customer reads. Compare stage timings and browser benchmarks before claiming a latency improvement.
- Dashboard shell and scope metadata render after authorization; the independent customer count is streamed inside Suspense with a loading fallback, still separately authorized by the backend.
- Next.js product UI providers retain separate Life/Health chunks. After authorization, the selected provider import overlaps active configuration resolution. Matching rule imports also overlap the synchronous effective-policy step where scheduling permits. No unrelated scope or screen is preloaded. The server composes only the active screen. Native React/Next loading replaces the legacy client preload wrapper.
- Workspace chooser links disable automatic bulk prefetch and request route prefetch only on pointer hover or keyboard focus, throttled per link for 30 seconds. No blanket prefetch of the tenant/product matrix.
- Registration tabbed layouts initially mount only the active tab body, keep visited bodies mounted, and reveal all on invalid review. React Hook Form defaults and Zod validation remain A101-owned; ordinary accordion input mounting is unchanged for safety.
- Life design condition rendering subscribes only to course, currency, premium method and receipt currency instead of all fields. UI appearance unchanged.
- Framework owns screen lifecycle and request timing. Workspace owns screen composers and tab mounting. Static TypeScript snapshots are resolved before rendering. Rule modules prepare immutable indexes once; repeated requests share source references and product base plans. See [ADR-029](decisions/ADR-029.md) for the isolated warm resolver benchmark (not an HTTP or browser measurement).

## Measurements and budgets

Set PERF_LOG=true in the portal environment for server render stage timings (session, backend-context, configuration-workflow/page, backend-customer-count). Only fixed labels and elapsed milliseconds are logged; no user, tenant, request body or customer data. API Server-Timing includes app total, access, parse and service durations on success/failure. Header durations can overlap conceptually with total time. SSR stage logs are not HTTP headers.

Production Playwright benchmark runs serially at tablet viewport on Alpha Life, Delta-12 Life and Beta Health, with a fresh browser context per scope and a repeated navigation. It measures navigation TTFB, first contentful paint when available, elapsed navigation-to-real-interaction (expands accordion or switches tabs), JavaScript resource count, transferred bytes and decoded bytes. This is a first-browser-load proxy, not a process/server cold-start benchmark; the server stays running between cases. No simulated network throttling, no production traffic, no INP/LCP claims. Browser cache/resource timing can report zero byte values for cached resources. Bundle analysis reports all emitted chunks and gzip estimates, not a per-route sum.

CI initially uses conservative smoke budgets (PERF_FORM_READY_MS=5000, PERF_TTFB_MS=2000, PERF_JS_DECODED_BYTES=5000000); override for controlled environments. These are regression guardrails, not business SLOs. Target local warm TTFB <300 ms, interactive <2s and subsequent screen transitions <300 ms after baseline measurement; collect real-user p75 LCP/INP and production cold starts before setting tighter limits. CI uploads the benchmark report; record comparative measurements before claiming gains. Separate API load test remains in hierarchical-performance.md.

## Safety and limitations

Do not eagerly preload every tenant, persist customer data globally, defer mandatory validation, or share mutable form state. Hidden normal accordion inputs remain mounted; full template registry is unchanged pending chunk evidence. Actual deployed device/network latency is not measured by this implementation. On chunk failure, route error UI is used; never automatically retry a submission. No new dependency, version bump or configuration format.

The committed transition benchmark drives NEXT, BACK, NEXT after edit and SUBMIT in a production-build Health journey. It records browser click-to-destination-ready time, decoded RSC response bytes and browser Server Action POST count, requiring one POST per transition. Conservative smoke limits PERF_TRANSITION_READY_MS=5000 and PERF_TRANSITION_RSC_BYTES=1000000 are regression guards only. These are not upstream API counts, wire bytes, p95 latency, or production capacity results. Measure against comparable pre-change builds before claiming improvement.
