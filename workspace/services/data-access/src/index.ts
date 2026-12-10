import { z } from 'zod';
import { isTenant, type AppContext } from '@company/platform-context';
// Runtime validation complements generated OpenAPI compile-time types.
export const contextSchema = z.object({ tenantId: z.string().refine(isTenant, 'Unknown tenant'), productId: z.enum(['life', 'health']), userId: z.string(), permissions: z.array(z.enum(['customer:read', 'application:create'])), locale: z.enum(['en', 'ja']) });
export const customerSchema = z.object({ id: z.string(), name: z.string(), email: z.string() });
export const customersSchema = z.array(customerSchema);
export type Customer = z.infer<typeof customerSchema>;
export const lifeDesignSchema = z.object({
    referenceDate: z.iso.date(), course: z.enum(['regular', 'optional', 'accumulation', '']),
    currency: z.enum(['USD', 'AUD', 'JPY', '']), guaranteePeriod: z.enum(['5', '10', '20', 'lifetime', '']),
    rider: z.enum(['none', 'yen', 'foreign', '']), premiumMethod: z.enum(['direct', 'desired', '']),
    accumulationRate: z.string().max(30).optional(), singlePremium: z.string().max(30).optional(),
    exchangeRate: z.string().max(30).optional(), crossRate: z.string().max(30).optional(),
    receiptCurrency: z.enum(['JPY', 'foreign', '']).optional(), installments: z.string().max(10).optional(),
    desiredPayment: z.string().max(30).optional()
}).superRefine((d, ctx) => {
    for (const key of ['course', 'currency', 'guaranteePeriod', 'rider', 'premiumMethod'] as const) {
        if (!d[key]) ctx.addIssue({ code: 'custom', path: [key], message: 'Select an option' });
    }
    const positive = (key: 'singlePremium' | 'exchangeRate' | 'crossRate' | 'desiredPayment' | 'installments' | 'accumulationRate', required: boolean, integer = false) => {
        const value = d[key];
        const invalid = value ? !/^\d+(\.\d+)?$/.test(value) || !Number.isFinite(Number(value)) || Number(value) <= 0 || (integer && !Number.isSafeInteger(Number(value))) : required;
        if (invalid) {
            ctx.addIssue({ code: 'custom', path: [key], message: integer ? 'Enter a positive whole number' : 'Enter a positive amount' });
        }
    };
    if (d.premiumMethod === 'direct') positive('singlePremium', true);
    if (d.premiumMethod === 'desired') positive('desiredPayment', true);
    if (d.currency !== 'JPY') positive('exchangeRate', true);
    if (d.currency === 'AUD') positive('crossRate', false);
    positive('accumulationRate', false);
    if (d.course === 'regular') positive('installments', true, true);
    if (d.course === 'regular' && !d.receiptCurrency) ctx.addIssue({ code: 'custom', path: ['receiptCurrency'], message: 'Select receipt currency' });
});
export type LifeDesign = z.infer<typeof lifeDesignSchema>;
export const applicationSchema = z.object({ name: z.string().trim().min(1).max(100), email: z.email().max(254), address: z.string().trim().min(1).max(200), insuredPersonName: z.string().trim().min(1).max(100), agentCode: z.string().trim().min(1).max(100), coverage: z.string().min(1), employer: z.string().max(100).optional(), payment: z.enum(['monthly', 'annual']), lifeDesign: lifeDesignSchema.optional() });
export type ApplicationInput = z.infer<typeof applicationSchema>;
export const receiptSchema = z.object({ id: z.string() });
export { ApiError, readResponse } from '@framework/http-client';
import { BrowserApiClient } from '@framework/http-client';
export const browserApi = new BrowserApiClient();
export function getCustomers(ctx: AppContext, signal?: AbortSignal) {
    return browserApi.request(`/api/${encodeURIComponent(ctx.tenantId)}/${ctx.productId}/customers`, customersSchema, { signal });
}
export function createApplication(ctx: AppContext, input: ApplicationInput) {
    return browserApi.request(`/api/${encodeURIComponent(ctx.tenantId)}/${ctx.productId}/applications`, receiptSchema, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input)
    });
}
