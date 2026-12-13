import { z } from 'zod';
import { isTenant, PRODUCTS } from '@workspace/scope';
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
import { applicationSchema } from './application';
export * from './application';
export const receiptSchema = z.object({
    id: z.string().refine((id) => id.trim().length > 0, 'Receipt ID required'),
});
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

/** Authorized committed checkpoint, not a browser cache. */
export const workflowResumeSchema = z
    .object({
        workflowId: z.uuid(),
        version: z.number().int().positive(),
        screenId: z.enum(['A101', 'A102', 'A103']),
        step: z.enum(['registration', 'confirmation', 'completion', 'details']),
        receiptId: z.string().min(1).nullable(),
        data: applicationSchema,
    })
    .strict()
    .refine((checkpoint) => {
        const completed = checkpoint.step === 'completion' || checkpoint.step === 'details';
        return (
            Boolean(checkpoint.receiptId) === completed &&
            checkpoint.screenId ===
                (checkpoint.step === 'registration'
                    ? 'A101'
                    : checkpoint.step === 'completion'
                      ? 'A103'
                      : 'A102')
        );
    }, 'Inconsistent committed checkpoint');
export type WorkflowResume = z.infer<typeof workflowResumeSchema>;
