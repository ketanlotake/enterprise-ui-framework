import { z } from 'zod';

/**
 * Transport contracts shared by every business process (ADR-048). A process builds its own
 * schemas from these with its model and screens; nothing here names a process.
 */
export const PROCESS_ACTIONS = ['NEXT', 'BACK', 'SUBMIT', 'DETAILS'] as const;
export type ProcessAction = (typeof PROCESS_ACTIONS)[number];

/** A step request is acknowledged only after the backend commits it. */
export function processTransitionSchema<M extends z.ZodType, S extends string>(
    model: M,
    screens: readonly [S, ...S[]],
) {
    return z.object({
        workflowId: z.uuid(),
        version: z.number().int().nonnegative(),
        action: z.enum(PROCESS_ACTIONS),
        data: model.optional(),
        requestedScreenId: z.enum(screens).optional(),
    });
}
/** What the shared process service handles: any process's step request. */
export type ProcessTransition = Readonly<{
    workflowId: string;
    version: number;
    action: ProcessAction;
    data?: Readonly<Record<string, unknown>>;
    requestedScreenId?: string;
}>;
/** What a committed step returns to the shared process runtime. */
export type ProcessCheckpoint = Readonly<{
    workflowId: string;
    version: number;
    screenId: string;
    receiptId?: string | null;
    model: unknown;
}>;

/** The committed position a step response carries next to its server-composed view. */
export function processViewAcknowledgementSchema<S extends string>(screens: readonly [S, ...S[]]) {
    return z
        .object({
            workflowId: z.uuid(),
            version: z.number().int().positive(),
            screenId: z.enum(screens),
            receiptId: z.string().min(1).nullable().optional(),
        })
        .strict();
}

/**
 * The destination screen's next-screen lists, as every step response carries them (ADR-045). Each
 * list is non-empty and ends with an unconditional default; rule names are checked when chosen.
 */
export function screenNextSchema<S extends string>(screens: readonly [S, ...S[]]) {
    return z.record(
        z.string().regex(/^[A-Z][A-Z_]*$/),
        z
            .array(z.object({ when: z.string().min(1).optional(), to: z.enum(screens) }).strict())
            .min(1)
            .refine(
                (list) => list.at(-1)?.when === undefined,
                'Last destination must be the default',
            ),
    );
}
