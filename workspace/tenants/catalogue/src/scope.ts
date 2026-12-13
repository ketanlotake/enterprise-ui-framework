// Input: Generated scope index, tenant/product values and permission requirements.
// Flow: Build hierarchy; test eligible scopes; derive context keys and permissions.
// Output: Scope identifiers, ancestry/eligibility helpers and AppContext contract.

import type { WorkspaceContext } from '@framework/contracts';
import { createHierarchy } from '#framework/configuration';
import raw from './scope-index.ts';
import { productAllowsTenant, type ProductTenantRestrictions } from './eligibility.ts';
import type { ProductId } from './configuration/contracts.ts';
export type { ProductId } from './configuration/contracts.ts';
export type TenantId = string;
export const CONFIGURATION_VERSION = raw.version;
export const PRODUCTS = Object.freeze([...raw.products] as ProductId[]);
const hierarchy = createHierarchy<{ parentId?: string }>(raw.tenants);
export const TENANTS = hierarchy.ids;
export function isTenant(value: string): value is TenantId {
    return hierarchy.has(value);
}
export function isProduct(value: string): value is ProductId {
    return PRODUCTS.some((p) => p === value);
}
const restrictions: ProductTenantRestrictions =
    (raw as typeof raw & { readonly productTenants?: ProductTenantRestrictions }).productTenants ??
    {};
export function supportsScope(tenant: string, product: string): boolean {
    return (
        isTenant(tenant) && isProduct(product) && productAllowsTenant(restrictions, tenant, product)
    );
}
export function eligibleProducts(tenant: string): readonly ProductId[] {
    return isTenant(tenant) ? PRODUCTS.filter((product) => supportsScope(tenant, product)) : [];
}
export const tenantPath = hierarchy.path;
export const rootTenant = hierarchy.root;
export type Permission = 'customer:read' | 'application:create';
export interface AppContext extends WorkspaceContext {
    tenantId: TenantId;
    productId: ProductId;
    userId: string;
    permissions: Permission[];
    locale: 'en' | 'ja';
}
export function can(ctx: AppContext, permission: Permission) {
    return ctx.permissions.includes(permission);
}
export function scopeKey(ctx: AppContext) {
    return [
        ctx.tenantId,
        ctx.productId,
        ctx.userId,
        ctx.locale,
        [...ctx.permissions].sort().join(','),
        CONFIGURATION_VERSION,
        tenantPath(ctx.tenantId).join('/'),
    ] as const;
}
