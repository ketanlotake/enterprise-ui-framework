import 'server-only';
import { readResponse, contextSchema, customersSchema, receiptSchema, type ApplicationInput } from './index';
import type { TenantId, ProductId } from '@company/platform-context';
type Scope = {
    tenantId: TenantId;
    productId: ProductId;
    userId: string;
    requestId?: string;
};
async function call(scope: Scope, endpoint: 'context' | 'customers' | 'applications', init?: RequestInit) {
    const base = process.env.BACKEND_URL;
    const secret = process.env.BACKEND_DEMO_SECRET;
    if (process.env.DEMO_MODE !== 'true' || !base || !secret)
        throw new Error('Demo backend is not configured');
    return fetch(new URL(`/api/v1/${scope.tenantId}/${scope.productId}/${endpoint}`, base), { ...init, cache: 'no-store', signal: AbortSignal.timeout(8000), headers: { 'Content-Type': 'application/json', 'X-Demo-Secret': secret, 'X-Demo-User': scope.userId, ...(scope.requestId ? { 'X-Request-ID': scope.requestId } : {}) } });
}
export const getContext = async (scope: Scope) => readResponse(await call(scope, 'context'), contextSchema);
export const getCustomersServer = async (scope: Scope) => readResponse(await call(scope, 'customers'), customersSchema);
export const createApplicationServer = async (scope: Scope, body: ApplicationInput) => readResponse(await call(scope, 'applications', { method: 'POST', body: JSON.stringify(body) }), receiptSchema);
