// Input: Tenant/product route values, session cookie and optional required permission.
// Flow: Validate scope, resolve session, fetch backend context, check identity and permission.
// Output: Authorized AppContext; invalid access is redirected or rejected.

import 'server-only';
import { cache } from 'react';
import { measureServerStage } from '@framework/request-pipeline';
import { notFound, redirect } from 'next/navigation';
import {
    isTenant,
    isProduct,
    supportsScope,
    can,
    type Permission,
} from '@company/platform-context';
import { ApiError } from '@company/data-access';
import { getContext } from '@company/data-access/server';
import { getUser } from './session';
export const requireContext = cache(async (tenant: string, product: string) => {
    if (!isTenant(tenant) || !isProduct(product) || !supportsScope(tenant, product)) notFound();
    const userId = await measureServerStage('session', getUser);
    if (!userId) redirect('/login');
    try {
        const ctx = await measureServerStage('backend-context', () =>
            getContext({ tenantId: tenant, productId: product, userId }),
        );
        if (ctx.tenantId !== tenant || ctx.productId !== product || ctx.userId !== userId)
            throw new Error('Backend context mismatch');
        return ctx;
    } catch (e) {
        if (e instanceof ApiError && (e.status === 403 || e.status === 404)) notFound();
        throw e;
    }
});
export async function requirePermission(tenant: string, product: string, permission: Permission) {
    const ctx = await requireContext(tenant, product);
    if (!can(ctx, permission)) notFound();
    return ctx;
}
