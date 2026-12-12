# V1 development — information registration and confirmation

## Approved UI

Apple-inspired, iPad-friendly visual style: neutral background, white rounded cards, subtle static translucent surfaces, a simple top header, three-step progress indicator and one prominent product-design card. No sidebar or bottom-right completion block on the application route. Landscape uses a 2:1 CSS grid; smaller screens use one column. Native CSS/MUI, system fonts, inline SVG icons, no additional dependencies, live blur or animation. The existing tenant theme supplies the accent color (Alpha blue, other tenants retain their configured branding).

## Flow and resource scopes

```mermaid
flowchart TD
    A[Authorized application route] --> B[Lazy product host / inherited tenant policy]
    B --> C[Shared immutable screen definition]
    C --> D[Mounted workflow: one RHF instance]
    D --> E[Information Registration]
    E -->|Validate only| F[Immutable review snapshot]
    F --> G[Confirmation]
    G -->|Edit, no API call| E
    G -->|Explicit confirmation, one pending submission| H[Existing protected API / Spring Boot]
    H -->|Validated receipt| I[Completion]
    H -->|Error| G
    I --> J[Read-only submitted details for this session]
```

- Shared UI templates: `libs/shared/screen-templates/src/WorkflowLayout.tsx` (frame, stepper, responsive columns, section, policy card, summary rows, actions). The shell shows the minimal header only on the application route; other routes retain existing navigation.
- `libs/domains/application/src/index.tsx` is the workflow controller/composition. The same scoped RHF instance survives edit/review transitions; collapsed registration inputs remain mounted and errors open all panels. Confirmation displays a frozen validated snapshot. No draft is saved to localStorage. Only the explicit final action posts to the existing BFF. A synchronous in-flight guard prevents repeated taps within the mounted confirmation screen; automatic mutation retry is disabled. An ambiguous network failure is not proof of non-creation; durable backend idempotency is still required before production.
- `workflow.ts` defines pure immutable review/receipt transitions. A receipt is mandatory for completion. Completion details refer to the in-memory submitted snapshot, not a persistent retrieval API.
- `coverageLabel` is supplied by the selected product host, shared with its coverage selector, so review values cannot drift from product-specific display labels. Existing inheritance/slot resolution, mandatory employer validation, tenant isolation, authorization and server-side validation are unchanged. The effective tenant/product configuration is not duplicated.
- Only the product preview subscribes to coverage changes; common fields use localized RHF error subscriptions. Step transitions mount the active view; confirmation does not construct another editable form. Performance is designed, not benchmarked.

## Demo contract boundary

The implemented form uses all fields in the earlier `ApplicationInput` contract: contractor name, email and address, insured person name, agent code, coverage, payment frequency, and employer when required by the resolved policy. The approved mockups are visual references, not actual insurer specifications. Additional Japanese quotation data (kana/kanji name parts, birth dates, gender, relationship, structured addresses and phones, branch/CIF, calculation dates, course/currency/rate-guarantee/deposit options, single premium, insurer-sourced exchange and cross rates, calculated amounts and full agent details) requires an agreed API/domain model, validation and calculation integration. No fabricated calculated product values, document outputs or unsupported fields are shown. The backend still saves only a demo customer in memory; it does not create an actual policy or persistent application.

## Verification

`pnpm test:core` tests immutable snapshots and receipt transitions. `pnpm test` covers shared variant schemas, form isolation, review/edit preservation and no writes before confirmation. `pnpm test:e2e` exercises validation, editing, tablet/phone widths, final submission and read-only completion against the demo backend. Run the full CI and inspect the screens on actual iPad hardware before production use.

## Current Life design extension

The original UI design notes above describe the earlier common-field workflow. The current implementation adds the 13 Life design fields and scoped configuration. See [current Life specification](products/life.md) and [screen catalogue](screens/README.md) for actual behavior, disabled external actions and outstanding business rules.

## Workspace template ownership

Business templates, including workflow progress, policy card, section placement and actions, now live in workspace/screen-templates. The default layout is unchanged in intent; Delta variants demonstrate single-column and tabbed presentation. See [scoped screen templates](screen-templates.md) for actual layouts, configuration and safeguards. This is an implementation example, not new visual or insurer approval.

## Screen action execution

See [screen action lifecycle](screen-actions.md) for the screen-local action contract. Registration and submission share generic execution status while retaining the existing immutable review and receipt transitions. Lazy view loading still uses Suspense; ordinary component queries remain TanStack Query. No new workflow engine is required for this increment.

## Mandatory START and navigation outcomes

Every numbered screen now declares START. A101 and A104 use the explicit no-op for prepared input; A102/A103 check prerequisites; A105 uses the scoped read query. A101 validates locally; A102 owns the submission mutation and emits its receipt outcome; workflow.ts selects the destination and guards stale results. See [current contract](screen-actions.md), which supersedes earlier action ownership notes. Ordinary component API calls do not require screen or workflow registration.
