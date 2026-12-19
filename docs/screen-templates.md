# Workspace-owned screen templates — V1

Status: current V1 demo contract; configuration examples are provisional UI settings, not final business approval.

## Ownership
Platform provides the generic scoped resolver (`framework/configuration/src/templates.ts`), rendering runtime, design system and generic FormSection/LoadingState/ErrorState primitives. Development owns all business templates in `workspace/screen-templates/src`: workflow header/progress/actions and policy card (WorkflowLayout.tsx), columns/tabs (layouts.tsx), dashboard/search/completion (pages.tsx), typed renderer registry (registry.tsx) and provider (context.tsx). The compatibility alias @company/screen-templates now points to workspace; new development can use @workspace/screen-templates. Framework must not import either workspace alias. @framework/screen-templates exports only generic primitives.

Template IDs and sparse scoped settings are authored in each screen's [local metadata](screen-owned-configuration.md). [template-configuration.ts](../workspace/tenants/catalogue/src/template-configuration.ts) resolves and caches the allowed IDs and properties. The workspace registry binds IDs to executable React renderers. Arbitrary executable configuration and unregistered IDs are rejected.

## Resolution
Base defaults → common configuration → product → parent tenant → parent+product → child tenant → child+product (repeat root-to-leaf). Later applicable explicit properties override earlier ones. Unknown scope, duplicate scope, invalid screen/renderer/property, duplicate or unknown section IDs and invalid width fail resolution. Cache key contains V1 catalogue label, tenant, product and screen ID. Metadata is immutable; each mounted tab/accordion/form state remains local. Version stays V1.

| Screen | Registered IDs |
| --- | --- |
| A101 | registration-two-column, registration-single-column, registration-tabbed |
| A102 | confirmation-two-column, confirmation-single-column, confirmation-tabbed |
| A103 | completion-centered, completion-wide |
| A104 | dashboard-standard, dashboard-compact |
| A105 | search-stacked, search-side-filter |

## Reusable templates for future numbered screens

The workspace also registers ten additional patterns: details-standard, master-detail, selection-grid, documents-standard, decision-review, work-queue, comparison-table, history-timeline, report-standard and administration-split. They are available via BasicScreenTemplate with typed slots, but deliberately not assigned to any current numbered screen. See the [common enterprise screen catalogue and UI guide](basic-screen-templates.md) for all 22 template IDs, source paths, input/output contracts, usage, controls and Storybook previews. Declare the compatible ID in the owning screen metadata when a real screen is added. No generated registry or placeholder route is required.

## Supported properties

| Property | Values / default | Applied to |
| --- | --- | --- |
| templateId | Screen-specific registered ID | All screens |
| showProgress | Boolean / true | A101–A103 |
| showSubtitle | Boolean / true | A101–A103 |
| headerAlign | start / center | All |
| sidebarVisible | Boolean / true | A101/A102, side-filter search and basic split layouts; false stacks content without discarding it |
| sidebarPosition | left / right / top / bottom; right default | Workflow columns/tab ordering, side-filter search and basic split layouts; single-column maps left/top to above and right/bottom to below |
| sectionOrder | Partial unique registered ID list / empty | A101/A102; listed slots first, remainder sorted by component-level order then resolved composition order |
| actionAlign | start / center / end; end default | A101/A102 workflow actions |
| stickyActions | Boolean / false | A101/A102 workflow actions |
| density | comfortable / compact | Workflow sections, completion, dashboard/search and basic layout spacing |
| maxWidth | Integer 320–1920 CSS pixels; 1360 default | All screen frames; centered completion also caps at 660 |

No config can remove a required field or action. Sidebar contains coverage/employer inputs in registration; hiding the *separate sidebar* moves content into an inline panel or Coverage tab, never discards it. Tabbed registration replaces accordion toggles within the active panel. Visited tab panels remain mounted; unvisited registration tabs may defer mounting until selected; invalid review expands every panel and common accordion in applicable layouts; edit returns to the corresponding registration section (including Coverage). The confirmation checkbox, immutable review snapshot, server permissions, tenant constraints and submission guard are unchanged. Responsive layouts stack on narrow screens. Template order is independent of existing field/row component configuration; it does not reorder individual fields inside a group.

## Current demonstration

| Scope | A101 | A102 | A103 | A104 | A105 |
| --- | --- | --- | --- | --- | --- |
| Alpha Life / Health | Two-column | Two-column | Centered | Standard | Stacked |
| Delta (all products) | Single-column | Single-column | Centered | Compact | Side filter |
| Delta-13 Life | Single-column, product fields first | Single-column | Centered | Compact | Side filter |
| Delta-12 Health | Single-column | Single-column | Wide | Compact | Side filter |
| Delta-12 Life | Tabs; sticky actions | Tabs | Wide | Compact | Side filter |

Example Delta-12 Life settings (excerpt from A101 metadata overrides):
```typescript
{
  tenantId: 'delta-12',
  productId: 'life',
  template: {
    templateId: 'registration-tabbed',
    sidebarVisible: false,
    sectionOrder: ['section.contractor','section.insured','section.productFields','section.payment','section.agent'],
    stickyActions: true
  }
}
```
Retain all other properties in the existing matching override.
A101 order keys: section.contractor, section.insured, section.agent, section.payment, section.productFields. A102 uses section.productDesign instead of section.productFields. Product-only sections appear only when selected by the [server-resolved composition](screen-composition.md); absent slots are not fabricated. Coverage remains a protected, separate named slot. The example includes a Coverage tab rather than hiding mandatory inputs.

## Developer workflow
1. Identify stable screen ID and scope; choose registered template ID and edit the owning screen's metadata.server.ts override; compile and check generated outputs. No new tenant-specific screen copy.
2. For a new renderer, implement typed frame/layout/action/page/body slots in workspace, register ID in registry.tsx and the owning screen's allowed template IDs when a real numbered screen uses it, and verify compatible screen kinds. Add tests proving every required slot renders once, preserves state and can be accessed after errors.
3. Update screen and template specs, ADR if needed, change journal and test evidence. Use feature/templates/<task> or the appropriate scope, PR, required CI and owner review. Do not change version.
4. For new screens, add template definition, catalogue entry, authorized route, and numbered spec.

Tests: core resolution across 36 tenants × 2 products × 5 screens (360 combinations), precedence, invalid IDs, duplicate scopes and mandatory slot ordering; React tests for registered ID agreement, scoped radio, tab-state preservation and invalid coverage visibility; Playwright tablet/phone test across Alpha, Delta-13 and Delta-12 and tabbed Life review/edit/submit-once flow. Exact results belong in the revision's CI and [verification report](../VERIFICATION.md). This is not a production insurer workflow or visual acceptance signoff.

Configuration source of truth is now modular TypeScript, with direct in-memory indexes. See [typed configuration and design flow](typed-configuration.md). Template resolution occurs on the server and route-specific snapshots are passed into client screens.

Template layouts consume explicit aside section metadata and a registered deferral capability. Tabbed rendering supplies section expansion context rather than comparing a template ID in each section. The workflow supplies progress labels and steps; section aliases are supplied by the renderer registration, not special-cased by the template.

