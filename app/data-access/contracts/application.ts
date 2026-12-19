import { z } from 'zod';
import { lifeDesignSchema } from './life-design';
import { APPLICATION_SCREEN_IDS } from '#app/screens/catalogue/identities.ts';
import { applicationProcess } from '#app/processes/application/definition/process.ts';
import { processScreen } from '#framework/configuration/index.ts';
import {
    processTransitionSchema,
    processViewAcknowledgementSchema,
    screenNextSchema,
} from './process';
export { type LifeDesign } from './life-design';
/** Explicit API contract composition. Product payloads are registered here, not in HTTP runtime logic. */
export const applicationSchema = z.object({
    name: z.string().trim().min(1).max(100),
    email: z.email().max(254),
    address: z.string().trim().min(1).max(200),
    insuredPersonName: z.string().trim().min(1).max(100),
    agentCode: z.string().trim().min(1).max(100),
    coverage: z.string().min(1),
    employer: z.string().max(100).optional(),
    payment: z.enum(['monthly', 'annual']),
    lifeDesign: lifeDesignSchema.optional(),
});
export type ApplicationInput = z.infer<typeof applicationSchema>;

const screens = APPLICATION_SCREEN_IDS as unknown as readonly [
    (typeof APPLICATION_SCREEN_IDS)[number],
    ...(typeof APPLICATION_SCREEN_IDS)[number][],
];
/** One application step request; the shared envelope with the application model (ADR-048). */
export const applicationTransitionSchema = processTransitionSchema(applicationSchema, screens);
export type ApplicationTransition = z.infer<typeof applicationTransitionSchema>;
/** RSC action metadata excludes configuration and START facts carried by the view. */
export const applicationViewAcknowledgementSchema = processViewAcknowledgementSchema(screens);
/** The REST acknowledgement also carries the payment the premium calculation needs. */
export const applicationAcknowledgementSchema = applicationViewAcknowledgementSchema
    .extend({ payment: z.enum(['monthly', 'annual']) })
    .strict();

/** A validated saved model plus the authoritative committed position. */
export const applicationCheckpointSchema = applicationAcknowledgementSchema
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
export type ApplicationCheckpoint = z.infer<typeof applicationCheckpointSchema>;
export const applicationViewCheckpointSchema = applicationViewAcknowledgementSchema.extend({
    model: applicationSchema,
});
export type ApplicationViewCheckpoint = z.infer<typeof applicationViewCheckpointSchema>;
/** The next-screen lists an application step response carries (ADR-045). */
export const applicationNextSchema = screenNextSchema(screens);
