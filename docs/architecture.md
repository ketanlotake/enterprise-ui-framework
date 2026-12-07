# Architecture and developer rules

## Dependency direction

Application composition → product and tenant modules → domain features → screen engine / shared UI / data access → foundation. Product Life may not import Health, and vice versa. Cross-product functionality belongs in a domain library when it represents the same business capability. Lower-level libraries must not depend on product implementations. Nx enforces both scope and type tags at lint time; add a tagged project for new libraries.

## Screen variation

Use a real React component for complex behaviour. Use configuration only for variations that are genuinely structural: order, insertion, labels, removal and selection of approved section IDs. The resolver processes global base → product → tenant → combined override. Invalid IDs, missing anchors, duplicates and removed mandatory sections fail immediately. Never evaluate arbitrary JavaScript received from the backend. If configurations become remote, validate using a versioned runtime schema and allowlisted registry; store configuration revisions with deployments. Permission checks select allowed screens separately, and Spring Boot enforces them independently. Product-specific coverage options and tenant-specific employer requirements are supplied through a typed policy at the composition root. Keep backend validation authoritative.

## Add a screen

1. Choose the owner: domain for shared business capability, product for product-specific behaviour, tenant for exceptional extensions.
2. Scaffold using `pnpm generate:screen life policy-details`. Expose the component through that product's public entry point, not a deep import.
3. Add a thin `page.tsx` to the appropriate route and call `requirePermission`. When a route is product-specific, deny other product IDs.
4. Compose `PageTemplate`, `FormSection` and design-system controls. Keep query/mutation functions separate from visual components. Add form schema and server rule validation for writes.
5. Add feature/permission metadata to navigation, then test both permitted and rejected access. Use MSW for component development; use Spring Boot for integration tests.
6. Extend the Playwright matrix with a representative tenant/product and permission role. Do not duplicate every test for all combinations: test override combinations in pure resolver tests and run critical journeys across scopes.

## API and state

Browser → typed same-origin BFF → server-only adapter → Spring Boot. Initial dashboard data is fetched directly by the Server Component using the server-only adapter. Browser reads/mutations use the BFF. Never import the server-only adapter in a client component. Spring Boot returns authorized tenant and product context. `cache: no-store` and `Cache-Control: private, no-store` are intentional for sensitive data. Client query keys include tenant, product and user; provider keys remount caches on scope changes. Local form state uses React Hook Form; query data uses TanStack Query; shared navigation state uses a scoped Zustand store. No global business-data store.

## Required production changes

- Replace demo identity selector and shared-secret header with real OIDC/OAuth2 authorization code flow (PKCE), server-side sessions/token storage and Spring Security OAuth2 resource server. Validate issuer, audience, expiry, signature and tenant memberships. Remove demo routes entirely; do not enable demo mode in production.
- Model entitlements, product access and authorization on backend; protect writes from CSRF, enforce request size/rate limits, audit actions and use HTTPS/secure cookies. Implement idempotency and concurrency controls for application submission. Do not log secrets or PII.
- Implement persistent database isolation (tenant IDs on every row, composite keys, scoped queries or stronger schema/database isolation as required). Test cross-tenant attempts at repository and API layers. Add DB migrations, data retention and backup policies.
- Verify OpenAPI from Spring Boot, pin toolchain and dependencies, commit a reviewed lockfile, add dependency/security scanning, CI contract-drift checks and generated-client integration. Add production tracing (OpenTelemetry instrumentation, correlation IDs, redaction), metrics and health endpoints.
- Review Next.js deployment and caching against tenant-switch behaviour, CSP, reverse-proxy origin configuration, bundle sizes and load test results. If teams need separate releases, evaluate multiple Next apps or micro-frontends with a clear ownership boundary rather than switching solely due to screen count.
- Register real CODEOWNERS, add protected branches, accessibility checks (axe) and visual regression baselines, set service SLOs. Use full localization catalogs and locale-aware formatting. Expand design tokens and templates only when repeated use proves the abstraction.

## Reference docs

- https://nx.dev/docs/features/enforce-module-boundaries
- https://nx.dev/docs/technologies/react/next/introduction
- https://nextjs.org/docs/app/guides/backend-for-frontend
- https://mui.com/material-ui/integrations/nextjs/
