import type { WorkspaceContext } from '#framework/contracts/index.ts';
import { createHierarchy } from '#framework/configuration/index.ts';
import raw from './scope-index.ts';
import { productAllowsTenant, type ProductTenantRestrictions } from './eligibility.ts';
import type { ProductId } from './catalogue/contracts.ts';
export type { ProductId } from './catalogue/contracts.ts';
export type TenantId = string;
const CONFIGURATION_VERSION = raw.version;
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
export const PERMISSIONS = Object.freeze(['customer:read', 'application:create'] as const);
export type Permission = (typeof PERMISSIONS)[number];
/** Browser-visible workspace identity and UI capabilities; never proof of authorization. */
export interface AppContext extends WorkspaceContext {
    readonly tenantId: TenantId;
    readonly productId: ProductId;
    readonly userId: string;
    readonly permissions: readonly Permission[];
    readonly locale: 'en' | 'ja';
}
/** Explicit allowlist at the server-to-browser boundary; never spread a server context. */
export function toBrowserContext(ctx: AppContext): AppContext {
    return {
        tenantId: ctx.tenantId,
        productId: ctx.productId,
        userId: ctx.userId,
        locale: ctx.locale,
        permissions: [...ctx.permissions],
    };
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
