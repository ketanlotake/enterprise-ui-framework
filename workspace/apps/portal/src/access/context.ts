import 'server-only';
import { measureServerStage, RequestError } from '@framework/request-pipeline';
import { notFound, redirect } from 'next/navigation';
import {
    isTenant,
    isProduct,
    supportsScope,
    can,
    type AppContext,
    type Permission,
} from '@company/platform-context';
import { ApiError } from '@company/data-access';
import { getContext } from '@company/data-access/server';
import { getUser } from './session';

declare const authorized: unique symbol;
/** Server-only proof of successful access resolution; not a browser credential. */
export type AuthorizedContext = AppContext & { readonly [authorized]: true };

/** Shared access validation; each page or API request resolves independently. */
export async function resolveAuthorizedContext(
    tenant: string,
    product: string,
    requestId?: string,
): Promise<AuthorizedContext> {
    if (!isTenant(tenant) || !isProduct(product) || !supportsScope(tenant, product))
        throw new RequestError(404);
    const userId = await measureServerStage('session', getUser);
    if (!userId) throw new RequestError(401);
    const ctx = await measureServerStage('backend-context', () =>
        getContext({ tenantId: tenant, productId: product, userId, requestId }),
    );
    if (ctx.tenantId !== tenant || ctx.productId !== product || ctx.userId !== userId)
        throw new RequestError(403);
    return ctx as AuthorizedContext;
}

export async function requireContext(tenant: string, product: string) {
    try {
        return await resolveAuthorizedContext(tenant, product);
    } catch (error) {
        if (error instanceof RequestError && error.status === 401) redirect('/login');
        if (
            (error instanceof RequestError || error instanceof ApiError) &&
            (error.status === 403 || error.status === 404)
        )
            notFound();
        throw error;
    }
}

export async function requirePermission(tenant: string, product: string, permission: Permission) {
    const ctx = await requireContext(tenant, product);
    if (!can(ctx, permission)) notFound();
    return ctx;
}
