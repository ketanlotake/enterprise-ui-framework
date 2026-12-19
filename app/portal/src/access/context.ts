import 'server-only';
import {
    createRequestContext,
    measureServerStage,
    RequestError,
    type RequestContext,
} from '#framework/request-pipeline/index.ts';
import { notFound, redirect } from 'next/navigation';
import {
    isTenant,
    isProduct,
    supportsScope,
    can,
    type AppContext,
    type Permission,
} from '#app/configuration/index.ts';
import { ApiError } from '#app/data-access/index.ts';
import { getContext } from '#app/data-access/server.ts';
import { getUser } from './session';

declare const authorized: unique symbol;
/** Server-only proof of successful access resolution; not a browser credential. */
export type AuthorizedContext = AppContext & { readonly [authorized]: true };
/** The one per-request object a page, action or API route passes end to end. */
export type PageContext = RequestContext<AuthorizedContext>;

/** Shared access validation; each page or API request resolves independently. */
export async function resolveAuthorizedContext(
    tenant: string,
    product: string,
    requestId: string,
): Promise<AuthorizedContext> {
    if (!isTenant(tenant) || !isProduct(product) || !supportsScope(tenant, product))
        throw new RequestError(404);
    const userId = await measureServerStage('session', getUser);
    if (!userId) throw new RequestError(401);
    const context = await measureServerStage('backend-context', () =>
        getContext({ tenantId: tenant, productId: product, userId, requestId }),
    );
    if (context.tenantId !== tenant || context.productId !== product || context.userId !== userId)
        throw new RequestError(403);
    const verified: AppContext = { ...context, tenantId: tenant, productId: product };
    return verified as AuthorizedContext;
}

/** Page entry: resolve access once and create this request's only context object. */
export async function requireContext(tenant: string, product: string): Promise<PageContext> {
    const requestId = crypto.randomUUID();
    try {
        return createRequestContext(
            await resolveAuthorizedContext(tenant, product, requestId),
            requestId,
        );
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
    const context = await requireContext(tenant, product);
    if (!can(context, permission)) notFound();
    return context;
}
