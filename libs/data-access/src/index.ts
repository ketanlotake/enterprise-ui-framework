import { z } from 'zod';
import { isTenant, type AppContext } from '@company/platform-context';
// Runtime validation complements generated OpenAPI compile-time types.
export const contextSchema = z.object({ tenantId: z.string().refine(isTenant, 'Unknown tenant'), productId: z.enum(['life', 'health']), userId: z.string(), permissions: z.array(z.enum(['customer:read', 'application:create'])), locale: z.enum(['en', 'ja']) });
export const customerSchema = z.object({ id: z.string(), name: z.string(), email: z.string() });
export const customersSchema = z.array(customerSchema);
export type Customer = z.infer<typeof customerSchema>;
export const applicationSchema = z.object({ name: z.string().trim().min(1).max(100), email: z.email().max(254), address: z.string().trim().min(1).max(200), insuredPersonName: z.string().trim().min(1).max(100), agentCode: z.string().trim().min(1).max(100), coverage: z.string().min(1), employer: z.string().max(100).optional(), payment: z.enum(['monthly', 'annual']) });
export type ApplicationInput = z.infer<typeof applicationSchema>;
export const receiptSchema = z.object({ id: z.string() });
export class ApiError extends Error {
    constructor(public status: number, message = 'Request failed') { super(message); }
}
export async function readResponse<T>(response: Response, schema: z.ZodType<T>): Promise<T> {
    if (!response.ok)
        throw new ApiError(response.status);
    return schema.parse(await response.json());
}
type Resource = 'customers' | 'applications';
/** Stateless singleton: all scope, input and cancellation are invocation parameters. */
export class BrowserApiClient {
    async request<T>(ctx: AppContext, resource: Resource, schema: z.ZodType<T>, init: RequestInit = {}) {
        const timeout = AbortSignal.timeout(15_000);
        const signal = init.signal ? AbortSignal.any([init.signal, timeout]) : timeout;
        const path = `/api/${ctx.tenantId}/${ctx.productId}/${resource}`;
        return readResponse(await fetch(path, { ...init, signal, credentials: 'same-origin', cache: 'no-store' }), schema);
    }
}
export const browserApi = new BrowserApiClient();
export function getCustomers(ctx: AppContext, signal?: AbortSignal) {
    return browserApi.request(ctx, 'customers', customersSchema, { signal });
}
export function createApplication(ctx: AppContext, input: ApplicationInput) {
    return browserApi.request(ctx, 'applications', receiptSchema, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input)
    });
}
