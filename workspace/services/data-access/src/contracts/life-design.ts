// Input: Life product design field definitions and accepted values.
// Flow: Declare the life design schema and derive its TypeScript type.
// Output: Life design data contract and validation schema.

import { z } from 'zod';
/** Product-specific transport contract and field validation. */
export const lifeDesignSchema = z
    .object({
        referenceDate: z.iso.date(),
        course: z.enum(['regular', 'optional', 'accumulation', '']),
        currency: z.enum(['USD', 'AUD', 'JPY', '']),
        guaranteePeriod: z.enum(['5', '10', '20', 'lifetime', '']),
        rider: z.enum(['none', 'yen', 'foreign', '']),
        premiumMethod: z.enum(['direct', 'desired', '']),
        accumulationRate: z.string().max(30).optional(),
        singlePremium: z.string().max(30).optional(),
        exchangeRate: z.string().max(30).optional(),
        crossRate: z.string().max(30).optional(),
        receiptCurrency: z.enum(['JPY', 'foreign', '']).optional(),
        installments: z.string().max(10).optional(),
        desiredPayment: z.string().max(30).optional(),
    })
    .superRefine((d, ctx) => {
        for (const key of [
            'course',
            'currency',
            'guaranteePeriod',
            'rider',
            'premiumMethod',
        ] as const) {
            if (!d[key]) ctx.addIssue({ code: 'custom', path: [key], message: 'Select an option' });
        }
        const positive = (
            key:
                | 'singlePremium'
                | 'exchangeRate'
                | 'crossRate'
                | 'desiredPayment'
                | 'installments'
                | 'accumulationRate',
            required: boolean,
            integer = false,
        ) => {
            const value = d[key];
            const invalid = value
                ? !/^\d+(\.\d+)?$/.test(value) ||
                  !Number.isFinite(Number(value)) ||
                  Number(value) <= 0 ||
                  (integer && !Number.isSafeInteger(Number(value)))
                : required;
            if (invalid) {
                ctx.addIssue({
                    code: 'custom',
                    path: [key],
                    message: integer ? 'Enter a positive whole number' : 'Enter a positive amount',
                });
            }
        };
        if (d.premiumMethod === 'direct') positive('singlePremium', true);
        if (d.premiumMethod === 'desired') positive('desiredPayment', true);
        if (d.currency !== 'JPY') positive('exchangeRate', true);
        if (d.currency === 'AUD') positive('crossRate', false);
        positive('accumulationRate', false);
        if (d.course === 'regular') positive('installments', true, true);
        if (d.course === 'regular' && !d.receiptCurrency)
            ctx.addIssue({
                code: 'custom',
                path: ['receiptCurrency'],
                message: 'Select receipt currency',
            });
    });
export type LifeDesign = z.infer<typeof lifeDesignSchema>;
