import 'server-only';
import { z } from 'zod';
import { readResponse, contextSchema, customersSchema, receiptSchema, ApiError, type ApplicationInput } from './index';
import { rootTenant, type TenantId, type ProductId } from '@company/platform-context';
import { createAdmissionGate, AdmissionError } from './admission';
type Scope = { tenantId: TenantId; productId: ProductId; userId: string; requestId?: string };
function positiveInt(name: string, fallback: number) {
    const value = Number(process.env[name] ?? fallback);
    if (!Number.isSafeInteger(value) || value <= 0) throw new Error(`Invalid ${name}`); return value;
}
const gate = createAdmissionGate({ global: positiveInt('BACKEND_MAX_IN_FLIGHT', 128), parent: positiveInt('BACKEND_MAX_PER_PARENT', 64), tenant: positiveInt('BACKEND_MAX_PER_TENANT', 32) });
const timeoutMs = positiveInt('BACKEND_TIMEOUT_MS', 5000);
if (timeoutMs > 60_000) throw new Error('BACKEND_TIMEOUT_MS must not exceed 60000');
async function call<T>(scope: Scope, endpoint: 'context' | 'customers' | 'customer-count' | 'applications', schema: z.ZodType<T>, init?: RequestInit): Promise<T> {
    const base = process.env.BACKEND_URL, secret = process.env.BACKEND_DEMO_SECRET;
    if (process.env.DEMO_MODE !== 'true' || !base || !secret) throw new Error('Demo backend is not configured');
    let release: () => void;
    try { release = gate.acquire(rootTenant(scope.tenantId), scope.tenantId); }
    catch (error) { if (error instanceof AdmissionError) throw new ApiError(error.status); throw error; }
    const signal = AbortSignal.timeout(timeoutMs);
    try {
        const response = await fetch(new URL(`/api/v1/${encodeURIComponent(scope.tenantId)}/${scope.productId}/${endpoint}`, base), { ...init, cache: 'no-store', signal, headers: { 'Content-Type': 'application/json', 'X-Demo-Secret': secret, 'X-Demo-User': scope.userId, ...(scope.requestId ? { 'X-Request-ID': scope.requestId } : {}) } });
        // Consume or cancel the body before returning capacity to the gate.
        if (!response.ok) { await response.body?.cancel(); throw new ApiError(response.status); }
        return await readResponse(response, schema);
    } catch (error) { if (signal.aborted) throw new ApiError(504, 'Upstream timeout'); throw error; }
    finally { release(); }
}
export const getContext = (scope: Scope) => call(scope, 'context', contextSchema);
export const getCustomersServer = (scope: Scope) => call(scope, 'customers', customersSchema);
const countSchema = z.object({ count: z.number().int().nonnegative() });
export const getCustomerCountServer = (scope: Scope) => call(scope, 'customer-count', countSchema);
export const createApplicationServer = (scope: Scope, body: ApplicationInput) => call(scope, 'applications', receiptSchema, { method: 'POST', body: JSON.stringify(body) });
