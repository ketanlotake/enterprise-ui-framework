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
export const workflowAcknowledgementSchema = z.object({
    workflowId: z.uuid(),
    version: z.number().int().positive(),
    screenId: z.enum(['A101', 'A102', 'A103']),
    receiptId: z.string().min(1).nullable().optional(),
    payment: z.enum(['monthly', 'annual']),
});
/** Validate the BFF's data-only destination configuration; never accept executable code. */
const componentPresentationSchema = z.object({
    label: z.string().optional(),
    description: z.string().optional(),
    visible: z.boolean().optional(),
    disabled: z.boolean().optional(),
    order: z.number().optional(),
    columns: z.union([z.literal(1), z.literal(2)]).optional(),
    component: z.enum(['select', 'radio']).optional(),
    variant: z.enum(['text', 'outlined', 'contained']).optional(),
    options: z.array(z.string()).optional(),
    defaultValue: z.string().optional(),
    required: z.boolean().optional(),
    readOnly: z.boolean().optional(),
    minLength: z.number().int().nonnegative().optional(),
    maxLength: z.number().int().nonnegative().optional(),
    min: z.number().optional(),
    max: z.number().optional(),
    precision: z.number().int().nonnegative().optional(),
    expanded: z.boolean().optional(),
    validationMessage: z.string().optional(),
});
export const activeScreenConfigurationSchema = z
    .object({
        screenId: workflowAcknowledgementSchema.shape.screenId,
        components: z.record(z.string(), componentPresentationSchema),
        template: z.object({
            templateId: z.string().min(1),
            showProgress: z.boolean(),
            showSubtitle: z.boolean(),
            sidebarVisible: z.boolean(),
            sidebarPosition: z.enum(['left', 'right', 'top', 'bottom']),
            headerAlign: z.enum(['start', 'center']),
            actionAlign: z.enum(['start', 'center', 'end']),
            stickyActions: z.boolean(),
            density: z.enum(['comfortable', 'compact']),
            maxWidth: z.number().int().min(320).max(1920),
            sectionOrder: z.array(z.string()),
        }),
        composition: z.array(z.object({ id: z.string().min(1), renderer: z.string().min(1) })),
    })
    .refine(
        (screen) =>
            Object.keys(screen.components).every((id) => id.startsWith(screen.screenId + '.')),
        'Component scope mismatch',
    );
export const workflowResponseSchema = workflowAcknowledgementSchema
    .extend({
        screen: activeScreenConfigurationSchema,
    })
    .refine((response) => response.screenId === response.screen.screenId, 'Screen mismatch');

export function transitionApplication(ctx: BrowserApiScope, input: WorkflowTransition) {
    return browserApi.request(
        `/api/${encodeURIComponent(ctx.tenantId)}/${ctx.productId}/workflow-transitions`,
        workflowResponseSchema,
        {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(input),
        },
    );
}
