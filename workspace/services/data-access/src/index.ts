// Input: Workspace context, application input or HTTP response data.
// Flow: Define response schemas and delegate scoped browser requests to the shared client.
// Output: Typed customer/application API results and shared contracts.

import { z } from 'zod';
import { isTenant, PRODUCTS, type AppContext } from '@workspace/scope';
// Runtime validation complements generated OpenAPI compile-time types.
export const contextSchema = z.object({
    tenantId: z.string().refine(isTenant, 'Unknown tenant'),
    productId: z.enum(PRODUCTS),
    userId: z.string(),
    permissions: z.array(z.enum(['customer:read', 'application:create'])),
    locale: z.enum(['en', 'ja']),
});
export const customerSchema = z.object({ id: z.string(), name: z.string(), email: z.string() });
export const customersSchema = z.array(customerSchema);
export type Customer = z.infer<typeof customerSchema>;
import type { ApplicationInput } from './contracts/application';
export * from './contracts/application';
export const receiptSchema = z.object({
    id: z.string().refine((id) => id.trim().length > 0, 'Receipt ID required'),
});
export { ApiError, readResponse } from '@framework/http-client';
import { BrowserApiClient } from '@framework/http-client';
export const browserApi = new BrowserApiClient();
export function getCustomers(ctx: AppContext, signal?: AbortSignal) {
    return browserApi.request(
        `/api/${encodeURIComponent(ctx.tenantId)}/${ctx.productId}/customers`,
        customersSchema,
        { signal },
    );
}
export function createApplication(ctx: AppContext, input: ApplicationInput) {
    return browserApi.request(
        `/api/${encodeURIComponent(ctx.tenantId)}/${ctx.productId}/applications`,
        receiptSchema,
        {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(input),
        },
    );
}
