import 'server-only';
import { sameOrigin } from '../access/session';
import { resolveAuthorizedContext, type AuthorizedContext } from '../access/context';
import { ApiError } from '#app/data-access/index.ts';
import {
    createApiExecutor,
    type AccessAdapter,
    type RouteParams,
} from '#framework/request-pipeline/index.ts';
// Production identity can replace the access adapter without changing endpoint contracts.
const demoAccess: AccessAdapter<AuthorizedContext> = Object.freeze({
    resolve: (_request: Request, { tenant, product }: RouteParams, requestId: string) =>
        resolveAuthorizedContext(tenant, product, requestId),
    sameOrigin,
});
export const defineApi = createApiExecutor(demoAccess, (error) =>
    error instanceof ApiError &&
    ((error.status >= 400 && error.status < 500) || [503, 504].includes(error.status))
        ? error.status
        : 502,
);
