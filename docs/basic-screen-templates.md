# Basic enterprise screen templates

**Status:** reusable UI implementations. They do not introduce new numbered screens, data models, business rules, permissions or endpoints. Use these patterns when a real business screen is developed. Existing A101–A105 continue using their existing registered template IDs.

## Available patterns

All implementations belong to the development team in [workspace/screen-templates/src](../workspace/screen-templates/src). They reuse the existing provider and registry, without adding a new engine or runtime dependency.

| Template ID | `kind` | Required content slots | Optional content slots | Example use |
| --- | --- | --- | --- | --- |
| details-standard | details | children | summary | Customer / policy details |
| master-detail | master-detail | list, detail | — | Select a record and view its details |
| selection-grid | selection | items (stable id and React node) | filters, empty | Product or plan selection |
| documents-standard | documents | documents | upload | Attachment list and upload area |
| decision-review | decision | review, decision | — | Approval / rejection review |
| work-queue | work-queue | filters, results | bulkActions | Pending tasks or application queue |

All require title and accept optional header actions. TypeScript enforces the required slot names for the selected kind. A resolved incompatible template ID throws rather than silently dropping required content. UI primitives, tables, queries, dialogs, upload validation, file handling, record selection, approval guards and action callbacks remain the caller's responsibility. The template does not infer authorization or perform API calls.

## Layout and responsive behavior

| Pattern | Tablet / desktop | Narrow viewport |
| --- | --- | --- |
| Details | Main content with optional summary | Stack both slots |
| Master–detail | Equal-width list and details | Stack list and details |
| Selection | Up to three columns | One column (two at small tablet width) |
| Documents | Document list and optional upload side panel | Stack |
| Decision | Review content and decision panel | Stack |
| Work queue | Filters, optional bulk actions, scrollable result panel | Same stacked structure |

Split layouts use the existing scoped sidebarVisible and sidebarPosition properties. Setting sidebarVisible:false changes the split to stacked content, **never hides a supplied slot**. Left/top orders the secondary panel first while the panel identity is preserved. Density, headerAlign and maxWidth flow through the shared page frame. Header actions can wrap. Workflow progress, sectionOrder and sticky workflow actions are not automatically implemented for these new patterns; use the applicable existing workflow template if required. Selection grids render supplied items and a caller-provided empty state or a neutral default; work queues provide layout only, not a data-grid engine.

## Implementation files

| File | Role |
| --- | --- |
| [basic-pages.tsx](../workspace/screen-templates/src/basic-pages.tsx) | Discriminated slot contracts, template IDs, responsive layouts |
| [registry.tsx](../workspace/screen-templates/src/registry.tsx) | Validates selected ID and kind; renders BasicScreenTemplate |
| [index.tsx](../workspace/screen-templates/src/index.tsx) | Public exports |
| [pages.tsx](../workspace/screen-templates/src/pages.tsx) | Shared page frame |
| [context.tsx](../workspace/screen-templates/src/context.tsx) | Reads resolved scope configuration |
| [basic-pages.stories.tsx](../workspace/screen-templates/src/basic-pages.stories.tsx) | Visual examples with sample content only |
| [basic-templates.vitest.tsx](../workspace/tests/basic-templates.vitest.tsx) | Required slots, scoped rendering, interaction and incompatible ID tests |

## Developer recipe

For a real future screen, allocate its stable ID and use the normal [screen generator and START lifecycle](developer-change-guide.md). In its local metadata.server.ts, include the appropriate literal template ID in the supported templates list. For example, a details screen can declare:

```ts
templates: ['details-standard'] as const,
overrides: [
    {tenantId:'delta-12',productId:'life',
     template:{sidebarVisible:false,density:'compact'}}
]
```

The screen receives its authorized page snapshot. Pass it through ScreenTemplateProvider and use BasicScreenTemplate inside the numbered screen definition. Illustrative screen body (no new screen or endpoint registered by this change):

```tsx
import { BasicScreenTemplate } from '@workspace/screen-templates';

function DetailsBody({ record, onBack }: {
    record: { reference: string; status: string };
    onBack: () => void;
}) {
    return <BasicScreenTemplate kind="details" title="Record details"
        actions={<button type="button" onClick={onBack}>Back</button>}
        summary={<p>{record.status}</p>}>
        <p>{record.reference}</p>
    </BasicScreenTemplate>;
}
```

The developer supplies the actual authorized data and navigation callback. The template only arranges content. For API reads use START or ordinary scoped queries as appropriate; for writes use the existing request pipeline and workflow/action guards. Do not place business behavior in the template. Scoped overrides can adjust supported layout properties; an incompatible kind cannot be selected just by changing templateId.

## Preview and verification

Run `pnpm storybook`, open http://localhost:6006 and select **Workspace / Basic screen templates**. Preview six patterns and the stacked decision variant; example upload and approval controls are intentionally disabled and do not call APIs.

Run `pnpm exec vitest run workspace/tests/basic-templates.vitest.tsx workspace/tests/components.vitest.tsx`, `pnpm verify:config`, `pnpm verify:layout`, `pnpm verify:docs`, lint, typecheck, production and Storybook builds, and required CI. Tests assert the supplied slots remain mounted, compatible registry bindings, local action ownership and a scoped layout resolution example. Browser/tablet visual acceptance is separate; no live business integration or performance improvement is claimed.

Advanced analytics/report, timeline and dedicated administration templates remain candidates for actual business requirements. Reuse these patterns and existing registration/search/dashboard components before introducing new template kinds.
