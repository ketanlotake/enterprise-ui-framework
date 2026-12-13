# Configurable component catalogue

The configuration source is [typed configuration manifest](../workspace/tenants/catalogue/src/configuration/index.ts). The typed component ID registry is `configuration/component-ids.ts`; common IDs and product-owned IDs are combined from the metadata manifest; unknown IDs fail compilation rather than silently doing nothing. The resolver accepts data only. A property is effective only when the corresponding renderer or validation adapter implements it. Raw MUI children do not automatically become configurable.

| Component ID or pattern | Current adapter |
| --- | --- |
| A101.screen, A102.screen, A103.screen | WorkflowFrame label/description |
| A101.layout, A102.layout | WorkflowColumns columns (1 or 2) |
| A101.section.contractor / insured / agent / payment | Title, order, initial expanded state |
| A101.section.productFields | Position of product field module |
| A101.section.productDesign / premium / payout | Life group label, order, columns |
| A101.field.name / email / address / insuredPersonName / agentCode / coverage / employer / payment | Named AppField labels/help; applicable constraints, defaults and select/radio |
| A101.field.lifeDesign.* | All 13 Life fields; see [Life specification](products/life.md) |
| A101.action.clear / next | Label and button variant; clear optional, next protected |
| A101.action.resetDesign / ttm / crossRate / calculatePremium | Label, variant, optional visibility; external actions remain disabled |
| A101.card.policy, A102.card.policy, A103.card.policy | Policy card title/description |
| A102.section.contractor / insured / agent / payment / productDesign | Title and ordering; edit labels via section ID + .edit |
| A102.row.name / email / address / insuredPersonName / agentCode / payment / lifeDesign.* | Summary label/order when stable ID supplied |
| A102.field.confirmed | Acknowledgement label; mandatory gating preserved |
| A102.action.back / submit / editProduct / backToCompletion | Action label/variant |
| A103.message.success | Success label and description |
| A103.action.details | Receipt detail action label/variant |
| A104.screen / section.workspace | Dashboard title and section title |
| A105.screen / field.filter | Search screen title and filter label/help |
| A105.column.name / column.email | Column label/order; email can be hidden, name protected |

## Inheritance and rules
Framework defaults → product → parent tenant → parent+product → child tenant → child+product, recursively. Merge properties; inherited required/option/numeric restrictions cannot be weakened. Options intersect and controls cannot invent product choices. Required actions cannot be hidden. Read-only requires a configured default; actual constraints are also checked by the Next.js service and Spring Boot. Business eligibility and authoritative insurer data remain separate.

Example Delta-12 Life uses radio currency with AUD default and Contract currency label. Delta's Advisor code label is inherited. These examples are not approved insurer rules. Arbitrary component replacement still requires a registered adapter; the [screen composition resolver](screen-composition.md) selects allowlisted coverage renderers and workflow sections.

When introducing a new ID or property, update the catalogue, implementation and relevant tests together.

Screen-wide layout configuration is independent of component configuration: see [workspace screen templates](screen-templates.md). The legacy A101/A102 layout.columns=1 still maps the two-column renderer to stacked content.

## Current component registration

The authoritative configurable IDs are the local screen metadata descriptors under `workspace/screens/metadata/`. Common party and Life design field names are shared where reused. `component-ids.ts` derives the TypeScript type and validates a requested ID against its owning descriptor; it is no longer a manually maintained global list. Only actual configurable IDs are declared. See [screen-owned configuration](screen-owned-configuration.md).
