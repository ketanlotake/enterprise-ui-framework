import type { TenantCatalogue } from './contracts.ts';
import { productPolicies } from '#app/products/registry.ts';
import { tenantDefinitions } from '#app/tenants/registry.ts';

export const tenantCatalogue = {
    version: 'v1',
    products: productPolicies,
    tenants: tenantDefinitions,
} as const satisfies TenantCatalogue;
