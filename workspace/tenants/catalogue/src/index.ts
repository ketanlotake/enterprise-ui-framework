import type { WorkspaceContext } from '@framework/contracts';
import { CONFIGURATION_VERSION, tenantPath, type TenantId, type ProductId } from './hierarchy.ts';
export * from './hierarchy.ts';
export { resolvePresentation } from './component-configuration.ts';
export type Permission = 'customer:read' | 'application:create';
export interface AppContext extends WorkspaceContext {
    tenantId: TenantId; productId: ProductId; userId: string; permissions: Permission[]; locale: 'en' | 'ja';
}
export function can(ctx: AppContext, permission: Permission): boolean { return ctx.permissions.includes(permission); }
export function scopeKey(ctx: AppContext) {
    return [ctx.tenantId, ctx.productId, ctx.userId, ctx.locale, [...ctx.permissions].sort().join(','), CONFIGURATION_VERSION, tenantPath(ctx.tenantId).join('/')] as const;
}

export { resolveScreenTemplate, templateDefinitions, type TemplateScreenId } from './template-configuration.ts';
