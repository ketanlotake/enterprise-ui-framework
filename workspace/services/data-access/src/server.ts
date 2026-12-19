import 'server-only';
import { z } from 'zod';
import {
    contextSchema,
    customersSchema,
    customerPageSchema,
    type CustomerSearch,
    receiptSchema,
    workflowAcknowledgementSchema,
    type ApplicationInput,
    type WorkflowTransition,
} from './contracts';
import { rootTenant, type TenantId, type ProductId } from '@company/platform-context';
import { createUpstreamClient } from '@framework/server-http';
type Scope = { tenantId: TenantId; productId: ProductId; userId: string; requestId?: string };
function positiveInt(name: string, fallback: number) {
    const value = Number(process.env[name] ?? fallback);
    if (!Number.isSafeInteger(value) || value <= 0) throw new Error(`Invalid ${name}`);
    return value;
}
const limits = {
    global: positiveInt('BACKEND_MAX_IN_FLIGHT', 128),
    parent: positiveInt('BACKEND_MAX_PER_PARENT', 64),
    tenant: positiveInt('BACKEND_MAX_PER_TENANT', 32),
};
const timeoutMs = positiveInt('BACKEND_TIMEOUT_MS', 5000);
if (timeoutMs > 60_000) throw new Error('BACKEND_TIMEOUT_MS must not exceed 60000');
const upstream = createUpstreamClient(limits, timeoutMs);
async function call<T>(
    scope: Scope,
    endpoint:
        | 'context'
        | 'customers'
        | 'customer-search'
        | 'customer-count'
        | 'applications'
        | 'workflow-transitions',
    schema: z.ZodType<T>,
    init?: RequestInit,
): Promise<T> {
    const base = process.env.BACKEND_URL,
        secret = process.env.BACKEND_DEMO_SECRET;
    if (process.env.DEMO_MODE !== 'true' || !base || !secret)
        throw new Error('Demo backend is not configured');
    return upstream(
        rootTenant(scope.tenantId),
        scope.tenantId,
        new URL(
            `/api/v1/${encodeURIComponent(scope.tenantId)}/${scope.productId}/${endpoint}`,
            base,
        ),
        schema,
        {
            ...init,
            headers: {
                'Content-Type': 'application/json',
                'X-Demo-Secret': secret,
                'X-Demo-User': scope.userId,
                ...(scope.requestId ? { 'X-Request-ID': scope.requestId } : {}),
            },
        },
    );
}
export const getContext = (scope: Scope) => call(scope, 'context', contextSchema);
export const getCustomersServer = (scope: Scope) => call(scope, 'customers', customersSchema);
const countSchema = z.object({ count: z.number().int().nonnegative() });
export const getCustomerCountServer = (scope: Scope) => call(scope, 'customer-count', countSchema);
export const createApplicationServer = (scope: Scope, body: ApplicationInput) =>
    call(scope, 'applications', receiptSchema, { method: 'POST', body: JSON.stringify(body) });

export const transitionApplicationServer = (scope: Scope, body: WorkflowTransition) =>
    call(scope, 'workflow-transitions', workflowAcknowledgementSchema, {
        method: 'POST',
        body: JSON.stringify(body),
    });
export const searchCustomersServer = (scope: Scope, query: CustomerSearch) =>
    call(scope, 'customer-search', customerPageSchema, {
        method: 'POST',
        body: JSON.stringify(query),
    });
