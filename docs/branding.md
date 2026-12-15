# Central branding and theme

Brand styling is separate from business policy, permissions and screen composition. The platform owns the reusable theme mechanism; the workspace owns company and tenant visual values.

## Ownership and change path

| File | Responsibility |
| --- | --- |
| `framework/core/contracts/src/index.ts` | Serializable Brand token contract |
| `framework/design-system/src/index.tsx` | createBrandTheme, DesignProvider, shared MUI control defaults |
| `workspace/tenants/catalogue/src/configuration/main-brand.ts` | Main company brand and inherited defaults |
| `workspace/tenants/catalogue/src/configuration/tenants/<tenant>/tenant.ts` | Sparse tenant override |
| `workspace/tenants/catalogue/src/configuration/policy.ts` | Resolve default, parent and child overrides in ancestry order |
| `workspace/shell/src/branding.tsx` | Main-brand header and footer, outside the tenant theme |
| `workspace/apps/portal/app/layout.tsx` | Main-brand provider for every route |
| `workspace/apps/portal/src/composition/tenant-product-layout.tsx` | Effective tenant provider for authorized page only; application reuses snapshot policy brand |

## Inheritance

Main company defaults → root tenant → child tenant → deeper descendants. Existing tenant settings and tenant-product brand patches apply within their level, so a child can override inherited properties. The main chrome never consumes those overrides.

For example, Alpha inherits the company primary color and radius; Delta defines its own primary and radius; Delta 12 overrides only its primary and name and inherits the remaining tokens. To change inherited buttons, tabs, radio buttons, selected states, progress indicators and themed cards, edit the relevant brand definition; no screen rewrite is needed. Explicit overrides remain intentional. Product-specific brand overrides are supported by the existing policy mechanism but are not needed for routine branding.

Main tokens include primary and secondary colors, page and paper surfaces, text and muted text, border, corner radius, font family, button height and button font weight. MUI semantic success/error/warning colors stay distinct; disabled and focus states remain accessible. Component-specific sizing for layout or semantic status is not a separate brand. New components must consume theme tokens rather than hard-code brand hex colors. Custom HTML controls should use the shared design system or theme values.

The supplied company color/name are demo defaults, not approved corporate assets. A real logo, legal footer copy, contrast checks against approved colors and visual regression across every supported screen remain release acceptance work.

## Verification

Run `pnpm format`, `pnpm verify:config`, `pnpm typecheck`, `pnpm test:core`, `pnpm test` and the full CI suite. Inspect Alpha, Beta and Delta 12 in both products, including registration, confirmation, completion, dashboard and search. Confirm that the header/footer remain the company brand while interactive controls and surfaces follow the tenant. Generated backend configuration is unchanged by visual tokens.
