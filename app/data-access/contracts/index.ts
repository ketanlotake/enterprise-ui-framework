import { z } from 'zod';
import { isTenant, PRODUCTS } from '#app/configuration/scope.ts';
import { APPLICATION_SCREEN_IDS } from '#app/screens/catalogue/identities.ts';
import {
    applicationProcess,
    processScreen,
} from '#app/processes/application/definition/process.ts';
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
    action: z.enum(['NEXT', 'BACK', 'SUBMIT', 'DETAILS']),
    data: applicationSchema.optional(),
    requestedScreenId: z.enum(APPLICATION_SCREEN_IDS).optional(),
});
export type WorkflowTransition = z.infer<typeof workflowTransitionSchema>;
export const workflowAcknowledgementSchema = z
    .object({
        workflowId: z.uuid(),
        version: z.number().int().positive(),
        screenId: z.enum(APPLICATION_SCREEN_IDS),
        receiptId: z.string().min(1).nullable().optional(),
        payment: z.enum(['monthly', 'annual']),
    })
    .strict();
/** RSC action metadata excludes configuration and START facts carried by the view. */
export const workflowViewAcknowledgementSchema = workflowAcknowledgementSchema
    .omit({ payment: true })
    .strict();

/** A validated saved model plus the authoritative committed position. */
export const workflowCheckpointSchema = workflowAcknowledgementSchema
    .extend({ model: applicationSchema })
    .refine(
        ({ payment, model, screenId, receiptId }) =>
            payment === model.payment &&
            (receiptId == null || Boolean(receiptId.trim())) &&
            // Base process check; scope processes are re-checked when the workflow restores.
            (screenId !== processScreen(applicationProcess, 'completion') || Boolean(receiptId)) &&
            (screenId !== processScreen(applicationProcess, 'registration') || !receiptId),
        'Invalid persisted workflow state',
    );
export type WorkflowCheckpoint = z.infer<typeof workflowCheckpointSchema>;
export const workflowViewCheckpointSchema = workflowViewAcknowledgementSchema.extend({
    model: applicationSchema,
});
export type WorkflowViewCheckpoint = z.infer<typeof workflowViewCheckpointSchema>;

/**
 * The destination screen's next-screen lists, as every step response carries them (ADR-045). Each
 * list is non-empty and ends with an unconditional default; rule names are checked when chosen.
 */
export const screenNextSchema = z.record(
    z.string().regex(/^[A-Z][A-Z_]*$/),
    z
        .array(
            z
                .object({ when: z.string().min(1).optional(), to: z.enum(APPLICATION_SCREEN_IDS) })
                .strict(),
        )
        .min(1)
        .refine((list) => list.at(-1)?.when === undefined, 'Last destination must be the default'),
);
