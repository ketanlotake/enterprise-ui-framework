# Health product — specification

**Status:** implemented demo; no insurer-approved product definition. Owner: application development and business/contract owners.

## 1. Common workflow and data

Uses shared A101 registration, A102 confirmation and A103 completion. No Life-specific design or lifeDesign inputs. Common party/payment fields and employer constraints are documented in [A101](../screens/A101.md); transport contract in [OpenAPI](../../workspace/contracts/openapi.yaml).

| Field | Options / rule |
| --- | --- |
| coverage | Required; standard (Standard) or premium (Premium); tenant policy may narrow |
| employer | Required where tenant policy requires it; not a Health-wide default |

## 2. Scope examples

| Scope | Effective behavior |
| --- | --- |
| Alpha Health | Standard/Premium; no required employer |
| Beta Health | Standard/Premium; required employer, Beta health application title, Send for review |
| Delta-20 Health | Premium only; required employer; registered alternative coverage renderer with plan information |

Coverage renderer replacement belongs to A101 screen metadata; coverage options and employer requirement belong to tenant/product policy. No cloned registration/confirmation screen. No additional Health-specific API or insurer calculation.

## 3. Implementation

- [Product policy](../../workspace/tenants/catalogue/src/configuration/products/health/definition.ts): base options and compatible alternate renderer ID.
- [Product UI](../../workspace/screens/A101-information-registration/client/products/health.tsx): coverage selection and label mapping.
- [Lazy host](../../workspace/apps/portal/src/composition/products/health.tsx): common coverage binding and Delta-20 extension.
- [A101 Health rules](../../workspace/screens/A101-information-registration/configuration/products/health.ts): scoped structural replacement.
- [Delta-20 policy](../../workspace/tenants/catalogue/src/configuration/tenants/delta/sub-tenants/delta-20/tenant.ts): narrowed coverage and employer rule.

## 4. Acceptance and open decisions

Verify inherited coverage options, required employer policy, alternate renderer compatibility, shared review/edit/submission and tenant isolation. Actual CI results belong to the tested revision. Real Health product rules, pricing, approved fields and durable application persistence remain open.
