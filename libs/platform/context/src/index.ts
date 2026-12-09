export const TENANTS = ['alpha', 'beta'] as const;
export const PRODUCTS = ['life', 'health'] as const;
export type TenantId = (typeof TENANTS)[number];
export type ProductId = (typeof PRODUCTS)[number];
export type Permission = 'customer:read' | 'application:create';
export interface AppContext {
    tenantId: TenantId;
    productId: ProductId;
    userId: string;
    permissions: Permission[];
    locale: 'en' | 'ja';
}
export function isTenant(value: string): value is TenantId {
    return TENANTS.some(id => id === value);
}
export function isProduct(value: string): value is ProductId {
    return PRODUCTS.some(id => id === value);
}
export function can(ctx: AppContext, permission: Permission): boolean {
    return ctx.permissions.includes(permission);
}
export function scopeKey(ctx: AppContext) {
    return [ctx.tenantId, ctx.productId, ctx.userId, ctx.locale, [...ctx.permissions].sort().join(',')] as const;
}
