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
import { applicationSchema, type ApplicationInput } from './contracts/application';
export * from './contracts/application';
export const receiptSchema = z.object({
    id: z.string().refine((id) => id.trim().length > 0, 'Receipt ID required'),
});
export { ApiError, readResponse } from '@framework/http-client';
import { BrowserApiClient } from '@framework/http-client';
export const browserApi = new BrowserApiClient();
type BrowserApiScope = Pick<AppContext, 'tenantId' | 'productId'>;
export function getCustomers(ctx: BrowserApiScope, signal?: AbortSignal) {
    return browserApi.request(
        `/api/${encodeURIComponent(ctx.tenantId)}/${ctx.productId}/customers`,
        customersSchema,
        { signal },
    );
}
export function createApplication(ctx: BrowserApiScope, input: ApplicationInput) {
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

/** A workflow transition is acknowledged only after the backend commits it. */
export const workflowTransitionSchema = z.object({
    workflowId: z.uuid(),
    version: z.number().int().nonnegative(),
    action: z.enum(['NEXT', 'BACK', 'SUBMIT', 'VIEW_DETAILS', 'BACK_TO_COMPLETION']),
    data: applicationSchema.optional(),
});
export type WorkflowTransition = z.infer<typeof workflowTransitionSchema>;
export const workflowAcknowledgementSchema = z
    .object({
        workflowId: z.uuid(),
        version: z.number().int().positive(),
        screenId: z.enum(['A101', 'A102', 'A103']),
        receiptId: z.string().min(1).nullable().optional(),
        payment: z.enum(['monthly', 'annual']),
    })
    .strict();
/** RSC action metadata excludes configuration and START facts carried by the view. */
export const workflowViewAcknowledgementSchema = workflowAcknowledgementSchema
    .omit({ payment: true })
    .strict();

export function transitionApplication(ctx: BrowserApiScope, input: WorkflowTransition) {
    return browserApi.request(
        `/api/${encodeURIComponent(ctx.tenantId)}/${ctx.productId}/workflow-transitions`,
        workflowAcknowledgementSchema,
        {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(input),
        },
    );
}
