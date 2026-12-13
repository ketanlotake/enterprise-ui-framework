// Input: Incoming request, route scope and endpoint definition.
// Flow: Wire demo access/origin checks and upstream error mapping into createApiExecutor.
// Output: Configured defineApi factory for portal routes.

import 'server-only';
import { getUser, sameOrigin } from './session';
import { isTenant, isProduct, supportsScope } from '@company/platform-context';
import { ApiError } from '@company/data-access';
import { getContext } from '@company/data-access/server';
import { createApiExecutor, RequestError, type AccessAdapter } from '@framework/request-pipeline';
// Replace this adapter with the actual enterprise identity/access integration.
// The existing demo session and backend access endpoint are deliberately local-only.
const demoAccess: AccessAdapter<import('@company/platform-context').AppContext> = Object.freeze({
    async resolve(
        _request: Request,
        { tenant, product }: import('@framework/request-pipeline').RouteParams,
        requestId: string,
    ) {
        if (!isTenant(tenant) || !isProduct(product) || !supportsScope(tenant, product))
            throw new RequestError(404);
        const userId = await getUser();
        if (!userId) throw new RequestError(401);
        const ctx = await getContext({ tenantId: tenant, productId: product, userId, requestId });
        if (ctx.userId !== userId || ctx.tenantId !== tenant || ctx.productId !== product)
            throw new RequestError(403);
        return ctx;
    },
    sameOrigin,
});
export const defineApi = createApiExecutor(demoAccess, (error) =>
    error instanceof ApiError &&
    ((error.status >= 400 && error.status < 500) || [503, 504].includes(error.status))
        ? error.status
        : 502,
);
